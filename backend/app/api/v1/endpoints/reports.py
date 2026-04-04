"""
Reports API endpoints for generating downloadable DOCX reports.
"""

import csv
from enum import Enum
from io import StringIO
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.database_models import (
    Evaluation,
    Conversation,
    GuardrailResult,
    MetricResult,
)
from app.services.report_exporter import (
    build_evaluation_report,
    build_agent_summary_report,
)

router = APIRouter()

DOCX_MEDIA_TYPE = (
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
)
CSV_MEDIA_TYPE = "text/csv"


class ExportFormat(str, Enum):
    docx = "docx"
    csv = "csv"


def _get_agent_sentiment_summary(agent_id: str, db: Session) -> dict:
    """Return count of each customer_end_sentiment value for an agent."""
    evaluations = (
        db.query(Evaluation)
        .join(Conversation, Evaluation.conversation_id == Conversation.id)
        .filter(Conversation.agent_id == agent_id)
        .all()
    )
    sentiment_counts = {}
    for e in evaluations:
        metrics = (e.evaluation_metadata or {}).get("metrics", {})
        sentiment = metrics.get("resolution", {}).get(
            "customer_end_sentiment", "unknown"
        )
        sentiment_counts[sentiment] = sentiment_counts.get(sentiment, 0) + 1
    return sentiment_counts


def _get_most_recent_suggestions(agent_id: str, db: Session) -> list:
    """Return suggestions from the most recent evaluation for an agent."""
    latest = (
        db.query(Evaluation)
        .join(Conversation, Evaluation.conversation_id == Conversation.id)
        .filter(Conversation.agent_id == agent_id)
        .order_by(Evaluation.evaluated_at.desc())
        .first()
    )
    if not latest:
        return []
    return (latest.evaluation_metadata or {}).get("suggestions", [])


def _build_agent_csv(
    agent_id: str,
    analytics_data: dict,
    sentiment_summary: dict,
    suggestions: list,
) -> str:
    """Serialise an agent report to a UTF-8 CSV string."""
    buf = StringIO()
    writer = csv.writer(buf)

    compliance_rate = analytics_data.get("compliance_rate")
    rate_str = f"{compliance_rate:.1%}" if compliance_rate is not None else "N/A"

    writer.writerow(["Agent Report"])
    writer.writerow(["Agent ID", agent_id])
    writer.writerow(["Total Evaluations", analytics_data.get("total_evaluations", 0)])
    writer.writerow(["Average Score", analytics_data.get("average_score", "N/A")])
    writer.writerow(["Compliance Rate", rate_str])

    writer.writerow([])
    writer.writerow(["Guardrail Pass Rates"])
    writer.writerow(["Guardrail", "Pass Rate"])
    for name, rate in analytics_data.get("guardrail_stats", {}).items():
        rate_display = (
            f"{rate:.1%}" if isinstance(rate, float) and rate <= 1 else str(rate)
        )
        writer.writerow([name.replace("_", " ").title(), rate_display])

    writer.writerow([])
    writer.writerow(["Customer Sentiment Trend"])
    writer.writerow(["Sentiment", "Count"])
    _ORDER = ["satisfied", "neutral", "frustrated", "escalated", "unknown"]
    ordered = [k for k in _ORDER if k in sentiment_summary]
    ordered += sorted(k for k in sentiment_summary if k not in _ORDER)
    for sentiment in ordered:
        writer.writerow([sentiment.capitalize(), sentiment_summary[sentiment]])

    writer.writerow([])
    writer.writerow(["Suggested Improvements (most recent evaluation)"])
    if suggestions:
        for i, s in enumerate(suggestions, 1):
            writer.writerow([f"{i}.", s])
    else:
        writer.writerow(["No suggestions available."])

    writer.writerow([])
    writer.writerow(["Evaluations Breakdown"])
    writer.writerow(["Date", "Score", "Status"])
    for ev in analytics_data.get("evaluations", []):
        writer.writerow(
            [
                ev.get("evaluated_at", ""),
                ev.get("overall_score", ""),
                ev.get("compliance_status", ""),
            ]
        )

    return buf.getvalue()


@router.get("/evaluation/{evaluation_id}")
async def export_evaluation_report(evaluation_id: str, db: Session = Depends(get_db)):
    """Export a single evaluation as a downloadable DOCX report."""

    evaluation = db.query(Evaluation).filter(Evaluation.id == evaluation_id).first()
    if not evaluation:
        raise HTTPException(
            status_code=404, detail=f"Evaluation {evaluation_id} not found"
        )

    conversation = (
        db.query(Conversation)
        .filter(Conversation.id == evaluation.conversation_id)
        .first()
    )

    agent_id = conversation.agent_id if conversation else "Unknown"

    # Build evaluation data dict
    evaluation_data = {
        "agent_id": conversation.agent_id if conversation else "Unknown",
        "evaluated_at": evaluation.evaluated_at,
        "overall_score": evaluation.overall_score,
        "compliance_status": evaluation.compliance_status,
        "guardrails": [
            {
                "guardrail_name": gr.guardrail_name,
                "passed": gr.passed,
                "score": gr.score,
            }
            for gr in evaluation.guardrail_results
        ],
        "metrics": [
            {
                "metric_name": m.metric_name,
                "score": m.score,
            }
            for m in evaluation.metric_results
        ],
        "suggestions": (
            evaluation.evaluation_metadata.get("suggestions", [])
            if evaluation.evaluation_metadata
            else []
        ),
    }

    buffer = build_evaluation_report(evaluation_data)

    return StreamingResponse(
        buffer,
        media_type=DOCX_MEDIA_TYPE,
        headers={
            "Content-Disposition": f'attachment; filename="evaluation-{evaluation_id}.docx"'
        },
    )


@router.get("/agent/{agent_id}")
async def export_agent_report(
    agent_id: str,
    format: Annotated[
        ExportFormat, Query(description="Export format: docx or csv")
    ] = ExportFormat.docx,
    db: Session = Depends(get_db),
):
    """Export an agent summary as a downloadable DOCX report."""

    conversations = (
        db.query(Conversation).filter(Conversation.agent_id == agent_id).all()
    )
    if not conversations:
        raise HTTPException(
            status_code=404, detail=f"No records found for agent {agent_id}"
        )

    conversation_ids = [c.id for c in conversations]
    evaluations = (
        db.query(Evaluation)
        .filter(Evaluation.conversation_id.in_(conversation_ids))
        .all()
    )

    if not evaluations:
        raise HTTPException(
            status_code=404, detail=f"No evaluations found for agent {agent_id}"
        )

    # Calculate stats
    total = len(evaluations)
    scores = [e.overall_score for e in evaluations if e.overall_score is not None]
    avg_score = sum(scores) / len(scores) if scores else None
    passed_count = sum(1 for e in evaluations if e.compliance_status == "PASSED")
    compliance_rate = passed_count / total if total > 0 else None

    # Guardrail stats
    guardrail_totals = {}
    guardrail_passes = {}
    for ev in evaluations:
        for gr in ev.guardrail_results:
            name = gr.guardrail_name
            guardrail_totals[name] = guardrail_totals.get(name, 0) + 1
            if gr.passed:
                guardrail_passes[name] = guardrail_passes.get(name, 0) + 1

    guardrail_stats = {
        name: guardrail_passes.get(name, 0) / guardrail_totals[name]
        for name in guardrail_totals
    }

    # Build evaluations list
    eval_list = sorted(
        [
            {
                "evaluated_at": e.evaluated_at,
                "overall_score": e.overall_score,
                "compliance_status": e.compliance_status,
            }
            for e in evaluations
        ],
        key=lambda x: x["evaluated_at"] or "",
        reverse=True,
    )

    analytics_data = {
        "total_evaluations": total,
        "average_score": avg_score,
        "compliance_rate": compliance_rate,
        "guardrail_stats": guardrail_stats,
        "evaluations": eval_list,
    }

    sentiment_summary = _get_agent_sentiment_summary(agent_id, db)
    suggestions = _get_most_recent_suggestions(agent_id, db)

    if format == ExportFormat.csv:
        csv_content = _build_agent_csv(
            agent_id, analytics_data, sentiment_summary, suggestions
        )
        return StreamingResponse(
            iter([csv_content.encode("utf-8")]),
            media_type=CSV_MEDIA_TYPE,
            headers={
                "Content-Disposition": f'attachment; filename="agent-report-{agent_id}.csv"'
            },
        )

    buffer = build_agent_summary_report(
        agent_id,
        analytics_data,
        sentiment_summary=sentiment_summary,
        suggestions=suggestions,
    )

    return StreamingResponse(
        buffer,
        media_type=DOCX_MEDIA_TYPE,
        headers={
            "Content-Disposition": f'attachment; filename="agent-report-{agent_id}.docx"'
        },
    )

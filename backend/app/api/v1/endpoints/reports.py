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


def _get_aggregated_suggestions(agent_id: str, db: Session) -> list:
    """
    Aggregate suggestions across ALL evaluations for an agent.
    Groups by guardrail, counts frequency, returns sorted by occurrence count.
    Each entry: { guardrail, count, total_evaluations, top_issue, top_suggestion, priority }
    """
    evaluations = (
        db.query(Evaluation)
        .join(Conversation, Evaluation.conversation_id == Conversation.id)
        .filter(Conversation.agent_id == agent_id)
        .order_by(Evaluation.evaluated_at.asc())
        .all()
    )
    if not evaluations:
        return []

    total = len(evaluations)
    guardrail_map: dict = {}
    PRIORITY_ORDER = {"high": 0, "medium": 1, "low": 2}

    for ev in evaluations:
        suggestions = (ev.evaluation_metadata or {}).get("suggestions", [])
        for s in suggestions:
            if not isinstance(s, dict):
                continue
            key = s.get("guardrail", "unknown")
            if key not in guardrail_map:
                guardrail_map[key] = {
                    "count": 0,
                    "issues": [],
                    "suggestions": [],
                    "priorities": [],
                }
            guardrail_map[key]["count"] += 1
            guardrail_map[key]["issues"].append(s.get("issue", ""))
            guardrail_map[key]["suggestions"].append(s.get("suggestion", ""))
            guardrail_map[key]["priorities"].append(s.get("priority", "low"))

    result = []
    for guardrail, data in guardrail_map.items():
        top_priority = sorted(
            data["priorities"], key=lambda p: PRIORITY_ORDER.get(p, 3)
        )[0]
        result.append({
            "guardrail": guardrail,
            "count": data["count"],
            "total_evaluations": total,
            "top_issue": data["issues"][-1],       # most recent
            "top_suggestion": data["suggestions"][-1],
            "priority": top_priority,
        })

    result.sort(key=lambda x: (-x["count"], {"high": 0, "medium": 1, "low": 2}.get(x["priority"], 3)))
    return result


def _build_agent_csv(
    agent_id: str,
    analytics_data: dict,
    sentiment_summary: dict,
    aggregated_suggestions: list,
) -> bytes:
    """
    Export agent evaluations as a clean flat CSV table.
    One row per evaluation — suitable for Excel filtering, sorting and pivoting.
    UTF-8 BOM prefix so Excel detects encoding correctly on Windows.
    """
    buf = StringIO()
    writer = csv.writer(buf)

    # Single header row
    writer.writerow([
        "Agent ID",
        "Date",
        "Score",
        "Status",
    ])

    # One data row per evaluation
    for ev in analytics_data.get("evaluations", []):
        dt = ev.get("evaluated_at", "")
        # Trim microseconds if present — cleaner in Excel
        if isinstance(dt, str) and "." in dt:
            dt = dt.split(".")[0]
        writer.writerow([
            agent_id,
            dt,
            round(float(ev.get("overall_score", 0)), 2) if ev.get("overall_score") is not None else "",
            ev.get("compliance_status", ""),
        ])

    return "\ufeff".encode("utf-8") + buf.getvalue().encode("utf-8")


@router.get("/evaluation/{evaluation_id}")
async def export_evaluation_report(
    evaluation_id: str,
    format: Annotated[
        ExportFormat, Query(description="Export format: docx or csv")
    ] = ExportFormat.docx,
    db: Session = Depends(get_db),
):
    """Export a single evaluation as a downloadable DOCX or CSV report."""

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

    guardrails = [
        {
            "guardrail_name": gr.guardrail_name,
            "passed": gr.passed,
            "score": gr.score,
        }
        for gr in evaluation.guardrail_results
    ]

    suggestions = (
        evaluation.evaluation_metadata.get("suggestions", [])
        if evaluation.evaluation_metadata
        else []
    )

    # ── CSV export ────────────────────────────────────────────────────────────
    if format == ExportFormat.csv:
        GUARDRAIL_DISPLAY = {
            "pii_detection":      "PII Detection",
            "tone_analysis":      "Tone Analysis",
            "completeness_check": "Completeness",
            "completeness":       "Completeness",
            "accuracy_check":     "Accuracy",
            "accuracy":           "Accuracy",
            "profanity_check":    "Profanity & Offensive Content",
            "brand_voice_check":  "Brand Voice & Compliance",
            "brand_voice":        "Brand Voice & Compliance",
        }

        dt = evaluation.evaluated_at
        if isinstance(dt, str) and "." in dt:
            dt = dt.split(".")[0]
        overall_score = (
            round(float(evaluation.overall_score), 2)
            if evaluation.overall_score is not None
            else ""
        )
        compliance = evaluation.compliance_status or ""

        buf = StringIO()
        writer = csv.writer(buf)

        # Single header row — every column described up front
        writer.writerow([
            "Agent ID",
            "Date",
            "Overall Score",
            "Compliance Status",
            "Guardrail",
            "Passed",
            "Guardrail Score",
        ])

        # One row per guardrail — summary columns repeat on each row
        # so the file can be filtered/pivoted in Excel without a second lookup
        for gr in guardrails:
            writer.writerow([
                agent_id,
                dt,
                overall_score,
                compliance,
                GUARDRAIL_DISPLAY.get(
                    gr["guardrail_name"],
                    gr["guardrail_name"].replace("_", " ").title(),
                ),
                "Yes" if gr["passed"] else "No",
                round(float(gr["score"]), 2) if gr["score"] is not None else "",
            ])

        csv_bytes = "\ufeff".encode("utf-8") + buf.getvalue().encode("utf-8")
        return StreamingResponse(
            iter([csv_bytes]),
            media_type=CSV_MEDIA_TYPE,
            headers={
                "Content-Disposition": f'attachment; filename="evaluation-{evaluation_id}.csv"'
            },
        )

    # ── DOCX export ───────────────────────────────────────────────────────────
    evaluation_data = {
        "agent_id": agent_id,
        "evaluated_at": evaluation.evaluated_at,
        "overall_score": evaluation.overall_score,
        "compliance_status": evaluation.compliance_status,
        "guardrails": guardrails,
        "metrics": [
            {
                "metric_name": m.metric_name,
                "score": m.score,
            }
            for m in evaluation.metric_results
        ],
        "suggestions": suggestions,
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
    avg_score = round(sum(scores) / len(scores), 2) if scores else None
    passed_count = sum(1 for e in evaluations if e.compliance_status == "PASSED")
    compliance_rate = passed_count / total if total > 0 else None

    # Guardrail stats — normalise key names to avoid duplicates
    # e.g. "accuracy" and "accuracy_check" are the same guardrail
    CANONICAL = {
        "accuracy":           "accuracy_check",
        "completeness":       "completeness_check",
        "tone":               "tone_analysis",
        "profanity":          "profanity_check",
        "brand_voice":        "brand_voice_check",
        "pii":                "pii_detection",
    }
    guardrail_totals = {}
    guardrail_passes = {}
    for ev in evaluations:
        for gr in ev.guardrail_results:
            name = CANONICAL.get(gr.guardrail_name, gr.guardrail_name)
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
    aggregated_suggestions = _get_aggregated_suggestions(agent_id, db)

    if format == ExportFormat.csv:
        csv_bytes = _build_agent_csv(
            agent_id, analytics_data, sentiment_summary, aggregated_suggestions
        )
        return StreamingResponse(
            iter([csv_bytes]),
            media_type=CSV_MEDIA_TYPE,
            headers={
                "Content-Disposition": f'attachment; filename="agent-report-{agent_id}.csv"'
            },
        )

    buffer = build_agent_summary_report(
        agent_id,
        analytics_data,
        sentiment_summary=sentiment_summary,
        aggregated_suggestions=aggregated_suggestions,
    )

    return StreamingResponse(
        buffer,
        media_type=DOCX_MEDIA_TYPE,
        headers={
            "Content-Disposition": f'attachment; filename="agent-report-{agent_id}.docx"'
        },
    )
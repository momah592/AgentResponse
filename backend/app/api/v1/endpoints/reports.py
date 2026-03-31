"""
Reports API endpoints for generating downloadable DOCX reports.
"""

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.database_models import Evaluation, Conversation, GuardrailResult, MetricResult
from app.services.report_exporter import build_evaluation_report, build_agent_summary_report

router = APIRouter()

DOCX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


@router.get("/evaluation/{evaluation_id}")
async def export_evaluation_report(evaluation_id: str, db: Session = Depends(get_db)):
    """Export a single evaluation as a downloadable DOCX report."""
    
    evaluation = db.query(Evaluation).filter(Evaluation.id == evaluation_id).first()
    if not evaluation:
        raise HTTPException(status_code=404, detail=f"Evaluation {evaluation_id} not found")
    
    conversation = db.query(Conversation).filter(
        Conversation.id == evaluation.conversation_id
    ).first()
    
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
        "suggestions": evaluation.evaluation_metadata.get("suggestions", [])
            if evaluation.evaluation_metadata else [],
    }
    
    buffer = build_evaluation_report(evaluation_data)
    
    return StreamingResponse(
        buffer,
        media_type=DOCX_MEDIA_TYPE,
        headers={"Content-Disposition": f'attachment; filename="evaluation-{evaluation_id}.docx"'}
    )


@router.get("/agent/{agent_id}")
async def export_agent_report(agent_id: str, db: Session = Depends(get_db)):
    """Export an agent summary as a downloadable DOCX report."""
    
    conversations = db.query(Conversation).filter(Conversation.agent_id == agent_id).all()
    if not conversations:
        raise HTTPException(status_code=404, detail=f"No records found for agent {agent_id}")
    
    conversation_ids = [c.id for c in conversations]
    evaluations = db.query(Evaluation).filter(
        Evaluation.conversation_id.in_(conversation_ids)
    ).all()
    
    if not evaluations:
        raise HTTPException(status_code=404, detail=f"No evaluations found for agent {agent_id}")
    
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
    
    buffer = build_agent_summary_report(agent_id, analytics_data)
    
    return StreamingResponse(
        buffer,
        media_type=DOCX_MEDIA_TYPE,
        headers={"Content-Disposition": f'attachment; filename="agent-report-{agent_id}.docx"'}
    )
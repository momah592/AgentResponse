from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.models.database_models import Conversation, Evaluation, GuardrailResult
from app.models.schemas import (
    AgentAnalyticsResponse,
    AgentGuardrailAveragesResponse,
    EvaluationSummaryItem,
    EvaluationList,
    GuardrailAverageItem,
)

router = APIRouter()


@router.get("/agent/{agent_id}", response_model=AgentAnalyticsResponse)
async def get_agent_analytics(agent_id: str, db: Session = Depends(get_db)):
    rows = (
        db.query(Evaluation)
        .join(Conversation, Evaluation.conversation_id == Conversation.id)
        .filter(Conversation.agent_id == agent_id)
        .order_by(Evaluation.evaluated_at.desc())
        .all()
    )

    if not rows:
        raise HTTPException(
            status_code=404,
            detail=f"No evaluations found for agent {agent_id}"
        )

    total = len(rows)
    average_score = sum(e.overall_score for e in rows) / total
    passed_count = sum(1 for e in rows if e.compliance_status == "PASSED")
    compliance_rate = passed_count / total

    items = [
        EvaluationSummaryItem(
            id=e.id,
            score=e.overall_score,
            status=e.compliance_status,
            evaluated_at=e.evaluated_at.isoformat() if e.evaluated_at else "",
        )
        for e in rows
    ]

    return AgentAnalyticsResponse(
        agent_id=agent_id,
        total_evaluations=total,
        average_score=round(average_score, 2),
        compliance_rate=round(compliance_rate, 2),
        evaluations=EvaluationList(items=items, total=total),
    )


@router.get("/agent/{agent_id}/guardrails", response_model=AgentGuardrailAveragesResponse)
async def get_agent_guardrail_averages(agent_id: str, db: Session = Depends(get_db)):
    """
    Returns average score per guardrail for a given agent across all their evaluations.
    Single query — no N+1 problem.
    """
    rows = (
        db.query(
            GuardrailResult.guardrail_name,
            func.avg(GuardrailResult.score).label("avg_score"),
        )
        .join(Evaluation, GuardrailResult.evaluation_id == Evaluation.id)
        .join(Conversation, Evaluation.conversation_id == Conversation.id)
        .filter(Conversation.agent_id == agent_id)
        .filter(GuardrailResult.score.isnot(None))
        .group_by(GuardrailResult.guardrail_name)
        .all()
    )

    if not rows:
        raise HTTPException(
            status_code=404,
            detail=f"No guardrail data found for agent {agent_id}",
        )

    return AgentGuardrailAveragesResponse(
        agent_id=agent_id,
        guardrail_averages=[
            GuardrailAverageItem(
                guardrail_name=row.guardrail_name,
                average_score=round(float(row.avg_score), 2),
            )
            for row in rows
        ],
    )

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.models.database_models import Conversation, Evaluation
from app.models.schemas import AgentAnalyticsResponse, EvaluationSummaryItem, EvaluationList

router = APIRouter()


@router.get("/agent/{agent_id}", response_model=AgentAnalyticsResponse)
async def get_agent_analytics(agent_id: str, db: Session = Depends(get_db)):
    # Fetch all evaluations for this agent via the conversation join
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
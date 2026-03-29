from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.core.database import get_db
from app.models.database_models import Conversation, Evaluation
from app.models.schemas import (
    AgentAnalyticsResponse,
    EvaluationSummaryItem,
    EvaluationList,
    DashboardStatsResponse,
    RecentEvaluationItem,
)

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
            status_code=404, detail=f"No evaluations found for agent {agent_id}"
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


@router.get("/dashboard", response_model=DashboardStatsResponse)
async def get_dashboard_stats(db: Session = Depends(get_db)):
    all_evals = db.query(Evaluation).all()
    total = len(all_evals)

    if total == 0:
        return DashboardStatsResponse(
            total_evaluations=0,
            average_score=0.0,
            compliance_rate=0.0,
            top_agent_id=None,
            top_agent_score=None,
            recent_evaluations=[],
        )

    average_score = round(sum(e.overall_score for e in all_evals) / total, 2)
    passed = sum(1 for e in all_evals if e.compliance_status == "PASSED")
    compliance_rate = round(passed / total, 2)

    top_agent_row = (
        db.query(
            Conversation.agent_id, func.avg(Evaluation.overall_score).label("avg_score")
        )
        .join(Evaluation, Evaluation.conversation_id == Conversation.id)
        .group_by(Conversation.agent_id)
        .order_by(desc("avg_score"))
        .first()
    )
    top_agent_id = None
    top_agent_score = None
    if top_agent_row:
        top_agent_id = top_agent_row.agent_id
        top_agent_score = round(float(top_agent_row.avg_score), 2)

    recent_rows = (
        db.query(Evaluation, Conversation)
        .join(Conversation, Evaluation.conversation_id == Conversation.id)
        .order_by(desc(Evaluation.evaluated_at))
        .limit(10)
        .all()
    )

    recent_evaluations = [
        RecentEvaluationItem(
            id=e.id,
            agent_id=c.agent_id,
            score=float(e.overall_score),
            status=e.compliance_status,
            evaluated_at=e.evaluated_at.isoformat() if e.evaluated_at else "",
        )
        for e, c in recent_rows
    ]

    return DashboardStatsResponse(
        total_evaluations=total,
        average_score=average_score,
        compliance_rate=compliance_rate,
        top_agent_id=top_agent_id,
        top_agent_score=top_agent_score,
        recent_evaluations=recent_evaluations,
    )

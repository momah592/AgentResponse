# backend/app/api/v1/endpoints/analytics.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.schemas import AgentAnalyticsResponse

router = APIRouter()

@router.get("/agent/{agent_id}", response_model=AgentAnalyticsResponse)
async def get_agent_analytics(agent_id: str, db: Session = Depends(get_db)):
    # Phase 1: mock response
    return AgentAnalyticsResponse(
        agent_id=agent_id,
        total_evaluations=42,
        average_score=0.81,
        compliance_rate=0.88
    )

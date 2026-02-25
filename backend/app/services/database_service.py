from __future__ import annotations

from typing import Optional, Any, Dict, List

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.database_models import (
    Conversation,
    Evaluation,
    GuardrailResult,
    MetricResult,
)
from app.models.schemas import ConversationInput


async def save_conversation(
    db: AsyncSession, conversation_data: ConversationInput
) -> Conversation:
    """Save a new conversation to the database. Returns the ORM object with generated ID."""
    try:
        data = (
            conversation_data.model_dump()
            if hasattr(conversation_data, "model_dump")
            else conversation_data.dict()
        )

        conversation = Conversation(**data)

        async with db.begin():
            db.add(conversation)
            await db.flush()

        await db.refresh(conversation)
        return conversation
    except SQLAlchemyError as e:
        raise RuntimeError(f"Failed to save conversation: {e}") from e


async def save_evaluation(
    db: AsyncSession, conversation_id: str, evaluation_data: dict
) -> Evaluation:
    """
    Save evaluation results including all guardrail and metric results.

    MUST use a transaction — save the evaluation row, all guardrail_results rows,
    and all metric_results rows atomically. If any insert fails, none should commit.
    """
    try:
        tx = db.begin_nested() if db.in_transaction() else db.begin()
        async with tx:
            evaluation = Evaluation(
                conversation_id=conversation_id,
                overall_score=evaluation_data["overall_score"],
                compliance_status=evaluation_data["compliance_status"],
                evaluation_metadata=evaluation_data.get("evaluation_metadata"),
            )
            db.add(evaluation)
            await db.flush()

            for g in evaluation_data.get("guardrails", []):
                db.add(
                    GuardrailResult(
                        evaluation_id=evaluation.id,
                        guardrail_name=g.get("guardrail_name") or g.get("name"),
                        passed=g["passed"],
                        score=g.get("score"),
                        severity=g.get("severity"),
                        violation_details=g.get("violation_details")
                        or g.get("details"),
                    )
                )

            for m in evaluation_data.get("metrics", []):
                db.add(
                    MetricResult(
                        evaluation_id=evaluation.id,
                        metric_name=m.get("metric_name") or m.get("name"),
                        score=m.get("score"),
                        metric_details=m.get("metric_details")
                        or m.get("details")
                        or m.get("metadata"),
                    )
                )

        await db.refresh(evaluation)
        return evaluation

    except SQLAlchemyError as e:

        raise RuntimeError(f"Failed to save evaluation: {e}") from e


async def get_evaluation_by_id(
    db: AsyncSession, evaluation_id: str
) -> Optional[Evaluation]:
    """Fetch a single evaluation with all related guardrail and metric results (eager load)."""
    try:
        stmt = (
            select(Evaluation)
            .options(
                selectinload(Evaluation.guardrail_results),
                selectinload(Evaluation.metric_results),
            )
            .where(Evaluation.id == evaluation_id)
        )
        res = await db.execute(stmt)
        return res.scalar_one_or_none()
    except SQLAlchemyError as e:
        raise RuntimeError(f"Failed to fetch evaluation {evaluation_id}: {e}") from e


async def list_evaluations(
    db: AsyncSession,
    agent_id: Optional[str] = None,
    compliance_status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[Evaluation]:
    """Fetch evaluations with optional filters. Used by the list endpoint and dashboard."""
    try:
        stmt = select(Evaluation).join(
            Conversation, Evaluation.conversation_id == Conversation.id
        )

        if agent_id is not None:
            stmt = stmt.where(Conversation.agent_id == agent_id)

        if compliance_status is not None:
            stmt = stmt.where(Evaluation.compliance_status == compliance_status)

        stmt = stmt.limit(limit).offset(offset)

        res = await db.execute(stmt)
        return res.scalars().all()
    except SQLAlchemyError as e:
        raise RuntimeError(f"Failed to list evaluations: {e}") from e


async def get_evaluations_by_agent(db: AsyncSession, agent_id: str) -> List[Evaluation]:
    """Fetch all evaluations for a given agent. Used by the analytics endpoint."""
    return await list_evaluations(db, agent_id=agent_id)

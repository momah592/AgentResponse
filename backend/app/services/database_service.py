from typing import Optional, Dict, Any

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload

from app.models.database_models import Conversation, Evaluation, GuardrailResult
from app.models.schemas import ConversationInput, ComplianceStatus


def create_conversation(
    db: Session, conversation_data: ConversationInput
) -> Conversation:
    """
    Create and persist a Conversation from the request schema.
    """
    try:
        conversation = Conversation(**conversation_data.dict())
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation
    except SQLAlchemyError as e:
        db.rollback()
        raise RuntimeError(f"Failed to create conversation: {e}") from e


def get_conversation_by_id(db: Session, conversation_id: str) -> Optional[Conversation]:
    """
    Retrieve a Conversation by UUID string, eagerly loading evaluations.
    """
    try:
        return (
            db.query(Conversation)
            .options(joinedload(Conversation.evaluations))
            .filter(Conversation.id == conversation_id)
            .first()
        )
    except SQLAlchemyError as e:
        raise RuntimeError(
            f"Failed to fetch conversation {conversation_id}: {e}"
        ) from e


def create_evaluation(
    db: Session,
    conversation_id: str,
    overall_score: float,
    compliance_status: ComplianceStatus,
) -> Evaluation:
    """
    Create and persist an Evaluation.
    Note: no request schema exists yet, so we accept explicit parameters.
    """
    try:
        evaluation = Evaluation(
            conversation_id=conversation_id,
            overall_score=overall_score,
            compliance_status=(
                compliance_status.value
                if hasattr(compliance_status, "value")
                else str(compliance_status)
            ),
        )
        db.add(evaluation)
        db.commit()
        db.refresh(evaluation)
        return evaluation
    except SQLAlchemyError as e:
        db.rollback()
        raise RuntimeError(f"Failed to create evaluation: {e}") from e


def get_evaluation_by_id(db: Session, evaluation_id: str) -> Optional[Evaluation]:
    """
    Retrieve an Evaluation by UUID string, eagerly loading conversation + guardrail_results.
    Requirement: use joinedload().
    """
    try:
        return (
            db.query(Evaluation)
            .options(
                joinedload(Evaluation.conversation),
                joinedload(Evaluation.guardrail_results),
            )
            .filter(Evaluation.id == evaluation_id)
            .first()
        )
    except SQLAlchemyError as e:
        raise RuntimeError(f"Failed to fetch evaluation {evaluation_id}: {e}") from e


def create_guardrail_result(
    db: Session,
    evaluation_id: str,
    guardrail_name: str,
    passed: bool,
    score: Optional[float] = None,
    violation_details: Optional[Dict[str, Any]] = None,
) -> GuardrailResult:
    """
    Create and persist a GuardrailResult.
    Note: schema uses "name" but DB uses "guardrail_name".
    """
    try:
        result = GuardrailResult(
            evaluation_id=evaluation_id,
            guardrail_name=guardrail_name,
            passed=passed,
            score=score,
            violation_details=violation_details,
        )
        db.add(result)
        db.commit()
        db.refresh(result)
        return result
    except SQLAlchemyError as e:
        db.rollback()
        raise RuntimeError(f"Failed to create guardrail result: {e}") from e

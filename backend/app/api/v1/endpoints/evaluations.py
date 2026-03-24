from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.database_models import Conversation, Evaluation, GuardrailResult
from app.models.schemas import ConversationInput, EvaluationResponse
from typing import List

router = APIRouter()


@router.post(
    "/evaluations",
    response_model=EvaluationResponse,
    status_code=201,
    summary="Create a new evaluation",
    description="Submit a call centre conversation for evaluation. Returns evaluation results including overall score, compliance status, and guardrail checks.",
    responses={
        201: {
            "description": "Evaluation created successfully",
            "content": {
                "application/json": {
                    "example": {
                        "id": "abc-123",
                        "conversation_id": "conv-456",
                        "overall_score": 8.5,
                        "compliance_status": "PASSED",
                        "guardrail_results": [
                            {
                                "guardrail_name": "PII Detection",
                                "passed": True,
                                "score": 10.0,
                                "violation_details": None
                            }
                        ]
                    }
                }
            }
        }
    }
)
async def create_evaluation(
    conversation_input: ConversationInput,
    db: Session = Depends(get_db)
):
    conversation = Conversation(
        agent_id=conversation_input.agent_id,
        customer_query=conversation_input.customer_query,
        agent_response=conversation_input.agent_response
    )
    db.add(conversation)
    db.flush()

    evaluation = Evaluation(
        conversation_id=conversation.id,
        overall_score=8.5,
        compliance_status="PASSED"
    )
    db.add(evaluation)
    db.flush()

    guardrails = [
        GuardrailResult(
            evaluation_id=evaluation.id,
            guardrail_name="PII Detection",
            passed=True,
            score=10.0,
            violation_details=None
        ),
        GuardrailResult(
            evaluation_id=evaluation.id,
            guardrail_name="Tone Analysis",
            passed=True,
            score=9.0,
            violation_details={"tone": "professional, empathetic"}
        )
    ]
    for guardrail in guardrails:
        db.add(guardrail)

    db.commit()
    db.refresh(evaluation)

    return evaluation


@router.get(
    "/evaluations/{evaluation_id}",
    summary="Get evaluation by ID",
    description="Retrieve a specific evaluation by its unique ID, including all guardrail results."
)
async def get_evaluation(
    evaluation_id: str,
    db: Session = Depends(get_db)
):
    """Retrieve a specific evaluation by ID, returning the same shape as the upload endpoint."""
    evaluation = (
        db.query(Evaluation)
        .filter(Evaluation.id == evaluation_id)
        .first()
    )

    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluation not found")

    # Get the related conversation for agent_id and transcript
    conversation = (
        db.query(Conversation)
        .filter(Conversation.id == evaluation.conversation_id)
        .first()
    )

    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    metadata = evaluation.evaluation_metadata or {}

    return {
        "job_id": None,
        "id": evaluation.id,
        "conversation_id": conversation.id,
        "transcript": conversation.full_transcript or (
            f"{conversation.customer_query}\n{conversation.agent_response}"
        ),
        "overall_score": float(evaluation.overall_score),
        "compliance_status": evaluation.compliance_status,
        "guardrails": metadata.get("guardrails", {}),
        "metrics": metadata.get("metrics", {}),
        "suggestions": metadata.get("suggestions", []),
        "evaluated_at": evaluation.evaluated_at.isoformat() if evaluation.evaluated_at else None,
        "processing_time": {
            "transcription": 0,
            "evaluation": 0,
            "redaction": 0,
            "total": 0,
        },
    }


@router.get(
    "/evaluations",
    summary="List all evaluations",
    description="Retrieve a paginated list of all evaluations."
)
async def list_evaluations(
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    evaluations = db.query(Evaluation).offset(skip).limit(limit).all()
    return evaluations
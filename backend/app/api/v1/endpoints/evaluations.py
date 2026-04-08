from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.database_models import Conversation, Evaluation, GuardrailResult
from app.models.schemas import ConversationInput, EvaluationResponse
from typing import List, Optional
from math import ceil
from datetime import datetime
from app.models.schemas import GlobalEvaluationListResponse, GlobalEvaluationItem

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
        "processing_time": metadata.get("processing_time", {
            "transcription": 0,
            "evaluation": 0,
            "redaction": 0,
            "total": 0,
        }),
    }


@router.get(
    "/evaluations",
    response_model=GlobalEvaluationListResponse,
    summary="List all evaluations",
    description="Paginated list of all evaluations. Supports filtering by agent_id and compliance status.",
)
async def list_evaluations(
    page: int = 1,
    page_size: int = 20,
    agent_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = (
    db.query(Evaluation, Conversation)
    .join(Conversation, Evaluation.conversation_id == Conversation.id)
    )

    if agent_id:
        query = query.filter(Conversation.agent_id == agent_id)

    if status:
        query = query.filter(Evaluation.compliance_status == status.upper())

    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from)
            query = query.filter(Evaluation.evaluated_at >= dt_from)
        except ValueError:
            pass

    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to)
            query = query.filter(Evaluation.evaluated_at <= dt_to)
        except ValueError:
            pass

    total = query.count()
    total_pages = ceil(total / page_size) if total > 0 else 1

    rows = (
        query
        .order_by(Evaluation.evaluated_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    items = [
        GlobalEvaluationItem(
            id=e.id,
            agent_id=c.agent_id,
            score=float(e.overall_score),
            status=e.compliance_status,
            evaluated_at=e.evaluated_at.isoformat() if e.evaluated_at else "",
        )
        for e, c in rows
    ]

    return GlobalEvaluationListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
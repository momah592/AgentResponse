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
    """
    Submit a conversation for evaluation.
    
    For MVP Week 1: Returns hardcoded evaluation for testing.
    Week 3: Will integrate with LLM team's guardrails.
    """
    # Create conversation
    conversation = Conversation(
        agent_id=conversation_input.agent_id,
        customer_query=conversation_input.customer_query,
        agent_response=conversation_input.agent_response
    )
    db.add(conversation)
    db.flush()  # Get ID without committing
    
    # TEMPORARY: Hardcoded evaluation for Week 1 testing
    evaluation = Evaluation(
        conversation_id=conversation.id,
        overall_score=8.5,
        compliance_status="PASSED"
    )
    db.add(evaluation)
    db.flush()
    
    # TEMPORARY: Hardcoded guardrail results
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
    response_model=EvaluationResponse,
    summary="Get evaluation by ID",
    description="Retrieve a specific evaluation by its unique ID, including all guardrail results."
)
async def get_evaluation(
    evaluation_id: str,
    db: Session = Depends(get_db)
):
    """Retrieve a specific evaluation by ID."""
    evaluation = db.query(Evaluation).filter(Evaluation.id == evaluation_id).first()
    
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluation not found")
    
    return evaluation

@router.get(
    "/evaluations",
    response_model=List[EvaluationResponse],
    summary="List all evaluations",
    description="Retrieve a paginated list of all evaluations. Use skip and limit parameters to control pagination."
)
async def list_evaluations(
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """List all evaluations with pagination."""
    evaluations = db.query(Evaluation).offset(skip).limit(limit).all()
    return evaluations
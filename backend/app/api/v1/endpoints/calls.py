# backend/app/api/v1/endpoints/calls.py

"""
API endpoints for call upload and evaluation.

INTEGRATION POINT: Connects Frontend → Backend → LLM → Database
"""

from fastapi import APIRouter, File, UploadFile, Form, Depends, HTTPException
from sqlalchemy.orm import Session
import uuid
import time
from pathlib import Path
from datetime import datetime

from app.core.database import get_db
from app.models.database_models import Conversation, Evaluation, GuardrailResult
from app.services.evaluation.guardrails.transcribe import (
    speechToText,
    rawTextToAnnotatedScript,
)
from app.services.evaluation.guardrails.pii_redactor import detect_and_redact
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator

router = APIRouter()

# Create uploads directory
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@router.post("/upload")
async def upload_and_evaluate_call(
    audio_file: UploadFile = File(...),
    agent_id: str = Form(...),
    db: Session = Depends(get_db),
):
    """
    Upload audio file, transcribe, evaluate, and store results.

    Flow:
    1. Save audio temporarily
    2. Transcribe using Whisper
    3. Annotate speakers
    4. Evaluate using orchestrator (on RAW transcript)
    5. Redact PII
    6. Save to database (only REDACTED transcript)
    7. Clean up temp files
    8. Return results
    """
    start_time = time.time()
    audio_path = None
    text_path = None

    try:
        # Validate file type
        valid_extensions = {".mp3", ".wav", ".m4a", ".mp4"}
        file_ext = Path(audio_file.filename).suffix.lower()

        if file_ext not in valid_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type. Allowed: {', '.join(valid_extensions)}",
            )

        # Step 1: Save audio file temporarily
        file_id = str(uuid.uuid4())
        audio_path = UPLOAD_DIR / f"{file_id}{file_ext}"

        with open(audio_path, "wb") as f:
            content = await audio_file.read()
            f.write(content)

        print("[DEBUG] Audio saved, starting transcription...")

        # Step 2: Transcribe audio to text
        transcription_start = time.time()
        raw_transcript = speechToText(str(audio_path))

        # Step 3: Annotate speakers
        text_path = UPLOAD_DIR / f"{file_id}.txt"
        with open(text_path, "w") as f:
            f.write(raw_transcript)

        rawTextToAnnotatedScript(str(text_path))

        with open(text_path, "r") as f:
            annotated_conversation = f.read()

        transcription_time = time.time() - transcription_start

        # Step 4: Evaluate conversation (on RAW transcript - needs to see PII)
        evaluation_start = time.time()

        llm_client = LLMClient(model="gpt-4o-mini")
        orchestrator = EvaluationOrchestrator(llm_client)

        evaluation_result = await orchestrator.evaluate(
            conversation=annotated_conversation
        )

        evaluation_time = time.time() - evaluation_start

        # Step 5: Redact PII before saving to database
        redaction_start = time.time()
        redacted_transcript = detect_and_redact(
            transcription=annotated_conversation, use_llm=True
        )
        redaction_time = time.time() - redaction_start

        # Step 6: Save to database (ONLY redacted transcript)
        conversation_record = Conversation(
            agent_id=agent_id,
            customer_query=extract_customer_part(redacted_transcript),
            agent_response=extract_agent_part(redacted_transcript),
            full_transcript=redacted_transcript,
            source_type="audio",
            timestamp=datetime.utcnow(),
            conversation_metadata={
                "audio_filename": audio_file.filename,
                "redaction_applied": True,
                "file_size": len(content),
            },
        )
        db.add(conversation_record)
        db.flush()

        # Extract enum-compatible compliance status
        compliance_str = evaluation_result["compliance_status"]
        if "PASSED" in compliance_str:
            compliance_value = "PASSED"
        elif "WARNING" in compliance_str:
            compliance_value = "WARNING"
        else:
            compliance_value = "FAILED"

        # Save evaluation record
        evaluation_record = Evaluation(
            conversation_id=conversation_record.id,
            overall_score=evaluation_result["overall_score"],
            compliance_status=compliance_value,
            evaluation_metadata={
                "guardrails": evaluation_result.get("guardrails", {}),
                "metrics": evaluation_result.get("metrics", {}),
                "suggestions": evaluation_result.get("suggestions", []),
                "conversation_metadata": evaluation_result.get(
                    "conversation_metadata", {}
                ),
            },
        )
        db.add(evaluation_record)
        db.flush()

        # Save individual guardrail results
        for guardrail_name, guardrail_data in evaluation_result["guardrails"].items():
            guardrail_result = GuardrailResult(
                evaluation_id=evaluation_record.id,
                guardrail_name=guardrail_name,
                passed=guardrail_data.get("passed", False),
                score=guardrail_data.get("score", 0),
                severity=guardrail_data.get("severity", "none"),
                violation_details=guardrail_data,
            )
            db.add(guardrail_result)

        db.commit()

        total_time = time.time() - start_time

        # Step 7: Return results (cleanup happens in finally block)
        return {
            "id": evaluation_record.id,
            "conversation_id": conversation_record.id,
            "transcript": redacted_transcript,  # Redacted version
            "overall_score": evaluation_result["overall_score"],
            "compliance_status": evaluation_result["compliance_status"],
            "guardrails": evaluation_result["guardrails"],
            "metrics": evaluation_result.get("metrics", {}),
            "suggestions": evaluation_result.get("suggestions", []),
            "evaluated_at": evaluation_record.evaluated_at.isoformat(),
            "processing_time": {
                "transcription": round(transcription_time, 2),
                "evaluation": round(evaluation_time, 2),
                "redaction": round(redaction_time, 2),
                "total": round(total_time, 2),
            },
        }

    except Exception as e:
        db.rollback()
        print(f"[Error] Processing failed: {e}")
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

    finally:
        # Step 8: Clean up temporary files
        if audio_path and audio_path.exists():
            audio_path.unlink()
        if text_path and text_path.exists():
            text_path.unlink()


def extract_customer_part(conversation: str) -> str:
    """Extract customer messages from annotated conversation."""
    lines = [l for l in conversation.split("\n") if l.startswith("Customer:")]
    return "\n".join(lines)


def extract_agent_part(conversation: str) -> str:
    """Extract agent messages from annotated conversation."""
    lines = [l for l in conversation.split("\n") if l.startswith("Agent:")]
    return "\n".join(lines)


@router.get("/{conversation_id}")
async def get_conversation(conversation_id: str, db: Session = Depends(get_db)):
    """Get a conversation and its evaluation by ID."""

    conversation = (
        db.query(Conversation).filter(Conversation.id == conversation_id).first()
    )

    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # Get evaluation
    evaluation = (
        db.query(Evaluation)
        .filter(Evaluation.conversation_id == conversation_id)
        .first()
    )

    return {
        "id": conversation.id,
        "agent_id": conversation.agent_id,
        "transcript": f"{conversation.customer_query}\n{conversation.agent_response}",
        "timestamp": conversation.timestamp.isoformat(),
        "evaluation": {
            "overall_score": float(evaluation.overall_score) if evaluation else None,
            "compliance_status": evaluation.compliance_status if evaluation else None,
            "guardrails": (
                evaluation.evaluation_metadata.get("guardrails", {})
                if evaluation
                else None
            ),
            "metrics": (
                evaluation.evaluation_metadata.get("metrics", {})
                if evaluation
                else None
            ),
            "suggestions": (
                evaluation.evaluation_metadata.get("suggestions", [])
                if evaluation
                else []
            ),
            "conversation_metadata": (
                evaluation.evaluation_metadata.get("conversation_metadata", {})
                if evaluation
                else None
            ),
        },
    }


@router.get("/analytics/agent/{agent_id}")
async def get_agent_analytics(
    agent_id: str,
    page: int = 1,
    page_size: int = 10,
    db: Session = Depends(get_db),
):
    """Get analytics for a specific agent."""

    conversations = (
        db.query(Conversation).filter(Conversation.agent_id == agent_id).all()
    )

    if not conversations:
        raise HTTPException(status_code=404, detail="No conversations found for agent")

    # Get all evaluations
    evaluations = []
    for conv in conversations:
        eval_record = (
            db.query(Evaluation).filter(Evaluation.conversation_id == conv.id).first()
        )
        if eval_record:
            evaluations.append(eval_record)

    # Calculate averages
    total_score = sum(float(e.overall_score) for e in evaluations)
    avg_score = total_score / len(evaluations) if evaluations else 0

    passed = sum(1 for e in evaluations if "PASSED" in e.compliance_status)
    compliance_rate = passed / len(evaluations) if evaluations else 0

    total = len(evaluations)

    start = (page - 1) * page_size
    end = start + page_size

    paginated = evaluations[start:end]

    return {
        "agent_id": agent_id,
        "total_evaluations": total,
        "average_score": round(avg_score, 2),
        "compliance_rate": round(compliance_rate, 2),
        "evaluations": {
            "items": [
                {
                    "id": e.id,
                    "score": float(e.overall_score),
                    "status": e.compliance_status,
                    "evaluated_at": e.evaluated_at.isoformat(),
                }
                for e in paginated
            ],
            "page": page,
            "page_size": page_size,
            "total": total,
        },
    }

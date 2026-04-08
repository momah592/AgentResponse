"""
API endpoints for call upload and evaluation.

INTEGRATION POINT: Connects Frontend → Backend → LLM → Database
"""

from fastapi import APIRouter, File, UploadFile, Form, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from starlette.responses import Response
from sqlalchemy.orm import Session
import uuid
import time
import asyncio
import os
from pathlib import Path
from datetime import datetime

from app.core.database import get_db, SessionLocal
from app.models.database_models import Conversation, Evaluation, GuardrailResult
from app.services.evaluation.guardrails.transcribe import annotateTranscriptAsync
from app.services.evaluation.guardrails.audio_processor import transcribe_audio
from app.services.evaluation.guardrails.pii_redactor import detect_and_redact
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator
from app.api.v1.endpoints.ws import send_progress
from app.services.evaluation.guardrails.call_validator import validate_call_transcript

router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Served audio directory (created on app startup via main.py)
AUDIO_SERVE_DIR = Path("uploads/served")

# Extension → MIME type mapping for audio files
AUDIO_MEDIA_TYPES = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
    ".mp4": "audio/mp4",
    ".webm": "audio/webm",
}

MAX_BATCH_SIZE = 10
MAX_FILE_SIZE = 500 * 1024 * 1024  # 25MB
VALID_EXTENSIONS = {".mp3", ".wav", ".m4a", ".mp4", ".webm"}

# Max files processed simultaneously in a batch.
# Each file fires up to 18 parallel LLM calls (6 guardrails × 2 models + meta judge).
# 2 concurrent files = ~36 LLM calls at peak — stays within paid-tier TPM limits.
# Lower to 1 if 429s persist; raise to 3 if quota allows.
BATCH_CONCURRENCY = 3


@router.get("/audio/{file_id}")
async def serve_audio(file_id: str, request: Request):
    """
    Stream a previously-evaluated audio file with range-request support.

    Returns 404 if the file has expired or was never created.
    ``file_id`` is the UUID assigned during evaluation (no extension).
    """
    for ext, media_type in AUDIO_MEDIA_TYPES.items():
        candidate = AUDIO_SERVE_DIR / f"{file_id}{ext}"
        if candidate.exists():
            file_path = str(candidate)
            file_size = os.path.getsize(file_path)

            range_header = request.headers.get("range")

            if range_header:
                range_spec = range_header.replace("bytes=", "")
                parts = range_spec.split("-")
                start = int(parts[0]) if parts[0] else 0
                end = int(parts[1]) if parts[1] else file_size - 1
                end = min(end, file_size - 1)
                content_length = end - start + 1

                with open(file_path, "rb") as f:
                    f.seek(start)
                    data = f.read(content_length)

                return Response(
                    content=data,
                    status_code=206,
                    headers={
                        "Content-Range": f"bytes {start}-{end}/{file_size}",
                        "Accept-Ranges": "bytes",
                        "Content-Length": str(content_length),
                        "Content-Type": media_type,
                    },
                )

            return FileResponse(
                path=file_path,
                media_type=media_type,
                filename=candidate.name,
                headers={"Accept-Ranges": "bytes"},
            )

    raise HTTPException(
        status_code=404,
        detail="Audio file not found or has expired.",
    )


async def _progress(job_id: str | None, step: str, status: str, value=None):
    """Fire a WebSocket progress event only if job_id is present (single upload)."""
    if job_id:
        await send_progress(job_id, step, status, value)


def validate_audio_file(filename: str, file_size: int) -> None:
    """Validate audio file type and size."""
    file_ext = Path(filename).suffix.lower()

    if file_ext not in VALID_EXTENSIONS:
        raise ValueError(
            f"Invalid file type. Allowed: {', '.join(sorted(VALID_EXTENSIONS))}"
        )

    if file_size > MAX_FILE_SIZE:
        raise ValueError("File exceeds 25MB limit.")


def extract_compliance_value(compliance_str: str) -> str:
    """Map orchestrator compliance string to enum-compatible value."""
    if "PASSED" in compliance_str:
        return "PASSED"
    elif "WARNING" in compliance_str:
        return "WARNING"
    return "FAILED"


async def _run_single_file_pipeline(
    audio_file: UploadFile,
    agent_id: str,
    db: Session,
    job_id: str | None = None,
):
    """
    Shared single-file processing pipeline used by both upload and batch-upload.
    job_id is optional — only provided for single uploads that use WebSocket progress.
    Raises on failure.
    """
    start_time = time.time()
    audio_path = None
    text_path = None
    content = None

    try:
        filename = audio_file.filename or "unknown"
        file_ext = Path(filename).suffix.lower()

        content = await audio_file.read()

        validate_audio_file(filename, len(content))

        file_id = str(uuid.uuid4())
        audio_path = UPLOAD_DIR / f"{file_id}{file_ext}"

        with open(audio_path, "wb") as f:
            f.write(content)

        print(f"[DEBUG] Audio saved for {filename}, starting transcription...")

        # Step 2: Transcribe
        transcription_start = time.time()
        raw_transcript = await transcribe_audio(str(audio_path))
        transcription_time = time.time() - transcription_start
        await _progress(job_id, "transcribe", "complete", transcription_time)

        # Step 3: Annotate speakers (async — does not block event loop)
        annotation_start = time.time()
        annotated_conversation = await annotateTranscriptAsync(raw_transcript)
        annotation_time = time.time() - annotation_start
        await _progress(job_id, "annotate", "complete")

        # Step 3.5: Validate transcript looks like a real call.
        # "error" severity aborts immediately — no LLM calls wasted on junk input.
        # "warning" severity lets evaluation proceed with a caveat surfaced to the user.
        call_severity, call_warning = validate_call_transcript(annotated_conversation)

        if call_severity == "error":
            raise ValueError(call_warning)

        # Step 4 + 5: Evaluate and redact in parallel.
        # Both only need the annotated transcript, so there is no dependency
        # between them — running them simultaneously saves ~15-20s.
        evaluation_start = time.time()
        llm_client = LLMClient(model="gpt-4o-mini")
        orchestrator = EvaluationOrchestrator(llm_client)

        evaluation_result, redacted_transcript = await asyncio.gather(
            orchestrator.evaluate(conversation=annotated_conversation),
            asyncio.to_thread(
                detect_and_redact,
                transcription=annotated_conversation,
                use_llm=True,
            ),
        )

        evaluation_time = time.time() - evaluation_start
        redaction_time = 0.0  # ran in parallel with evaluation — not separately timed
        await _progress(job_id, "pii", "complete")
        await _progress(job_id, "tone", "complete")
        await _progress(job_id, "completeness", "complete")
        await _progress(job_id, "accuracy", "complete")
        await _progress(job_id, "scoring", "complete")

        # Step 5: Redact PII before saving to database
        redaction_start = time.time()
        redacted_transcript = await asyncio.to_thread(
            detect_and_redact,
            transcription=annotated_conversation,
            use_llm=True,
        )
        redaction_time = time.time() - redaction_start

        # Calculate total time now (before DB save)
        total_time = time.time() - start_time

        # Step 6: Save to database (redacted transcript only)
        conversation_record = Conversation(
            agent_id=agent_id,
            customer_query=extract_customer_part(redacted_transcript),
            agent_response=extract_agent_part(redacted_transcript),
            full_transcript=redacted_transcript,
            source_type="audio",
            timestamp=datetime.utcnow(),
            conversation_metadata={
                "audio_filename": filename,
                "served_audio_filename": f"{file_id}{file_ext}",
                "redaction_applied": True,
                "file_size": len(content),
            },
        )
        db.add(conversation_record)
        db.flush()

        compliance_value = extract_compliance_value(
            evaluation_result["compliance_status"]
        )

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
                "customer_context": evaluation_result.get("customer_context", {}),
                "processing_time": {
                    "transcription": round(transcription_time, 2),
                    "evaluation": round(evaluation_time, 2),
                    "redaction": round(redaction_time, 2),
                    "total": round(total_time, 2),
                },
            },
        )
        db.add(evaluation_record)
        db.flush()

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

        # Step 7: Move audio to served directory
        audio_url = None
        if audio_path and audio_path.exists():
            AUDIO_SERVE_DIR.mkdir(parents=True, exist_ok=True)
            served_path = AUDIO_SERVE_DIR / f"{file_id}{file_ext}"
            audio_path.rename(served_path)
            audio_url = f"/api/v1/calls/audio/{file_id}"
            audio_path = None  # Prevent finally block from deleting it

        return {
            "id": evaluation_record.id,
            "conversation_id": conversation_record.id,
            "transcript": redacted_transcript,
            "warning": call_warning,
            "overall_score": evaluation_result["overall_score"],
            "compliance_status": evaluation_result["compliance_status"],
            "guardrails": evaluation_result["guardrails"],
            "metrics": evaluation_result.get("metrics", {}),
            "suggestions": evaluation_result.get("suggestions", []),
            "customer_context": evaluation_result.get("customer_context"),
            "evaluated_at": evaluation_record.evaluated_at.isoformat(),
            "audio_url": audio_url,
            "processing_time": {
                "transcription": round(transcription_time, 2),
                "annotation": round(annotation_time, 2),
                "evaluation": round(evaluation_time, 2),
                "redaction": round(redaction_time, 2),
                "total": round(total_time, 2),
            },
        }

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise

    finally:
        if audio_path and audio_path.exists():
            audio_path.unlink()
        if text_path and text_path.exists():
            text_path.unlink()  # only exists if annotation failed mid-write (legacy path)


@router.post("/upload")
async def upload_and_evaluate_call(
    audio_file: UploadFile = File(...),
    agent_id: str = Form(...),
    job_id: str = Form(...),
    db: Session = Depends(get_db),
):
    """
    Upload audio file, transcribe, evaluate, and store results.

    Flow:
    1. Save audio temporarily → signal "upload" complete
    2. Transcribe using Whisper (slow, 15-25s) → signal "transcribe" complete
    3. Annotate speakers → signal "annotate" complete
    4. Validate transcript looks like a real call centre interaction
    5. Evaluate using orchestrator (all guardrails in parallel) → signal guardrails complete
    6. Redact PII
    7. Save to database (only REDACTED transcript)
    8. Move audio to served directory
    9. Return results (including audio_url)

    The job_id is generated by the frontend and sent as form data.
    The frontend opens a WebSocket to /ws/evaluation/{job_id} BEFORE
    sending this request, so it can receive real-time progress events.
    """
    try:
        await send_progress(job_id, "upload", "complete")
        result = await _run_single_file_pipeline(audio_file, agent_id, db, job_id)
        return {**result, "job_id": job_id}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"[Error] Processing failed: {e}")
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


async def _process_single_file(
    audio_file: UploadFile,
    agent_id: str,
) -> dict:
    """
    Process one file for batch upload.
    Never raises - always returns success or failed.
    """
    filename = audio_file.filename or "unknown"
    db = SessionLocal()

    try:
        result = await _run_single_file_pipeline(audio_file, agent_id, db)
        return {
            "filename": filename,
            "status": "success",
            **result,
        }
    except ValueError as e:
        return {
            "filename": filename,
            "status": "failed",
            "error": str(e),
        }
    except Exception as e:
        print(f"[Error] Batch item failed [{filename}]: {e}")
        return {
            "filename": filename,
            "status": "failed",
            "error": f"Processing failed: {str(e)}",
        }
    finally:
        db.close()


@router.post("/batch-upload")
async def batch_upload_and_evaluate(
    audio_files: list[UploadFile] = File(...),
    agent_id: str = Form(...),
):
    """
    Upload and evaluate multiple audio files with controlled concurrency.
    Max 10 files per request.

    Files are processed BATCH_CONCURRENCY at a time rather than all at once.
    This prevents simultaneous LLM calls from exceeding the OpenAI TPM rate limit.
    Each file fires up to 18 parallel LLM calls internally, so running all files
    at once saturates the quota immediately on batches of 3+.
    """
    if len(audio_files) > MAX_BATCH_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_BATCH_SIZE} files per batch. Received {len(audio_files)}.",
        )

    batch_id = str(uuid.uuid4())
    semaphore = asyncio.Semaphore(BATCH_CONCURRENCY)

    async def _process_with_semaphore(audio_file: UploadFile) -> dict:
        async with semaphore:
            return await _process_single_file(audio_file, agent_id)

    tasks = [_process_with_semaphore(f) for f in audio_files]
    results = await asyncio.gather(*tasks, return_exceptions=False)

    succeeded = sum(1 for r in results if r.get("status") == "success")
    failed = len(results) - succeeded

    return {
        "batch_id": batch_id,
        "total": len(results),
        "succeeded": succeeded,
        "failed": failed,
        "results": results,
    }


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

    evaluations = []
    for conv in conversations:
        eval_record = (
            db.query(Evaluation).filter(Evaluation.conversation_id == conv.id).first()
        )
        if eval_record:
            evaluations.append(eval_record)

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
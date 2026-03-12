# backend/app/api/v1/endpoints/ws.py
"""
WebSocket endpoint for real-time pipeline progress updates.

The frontend connects after receiving a job_id from /calls/upload.
The backend calls send_progress() after each pipeline step completes.
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory store of active WebSocket connections keyed by job_id.
# Each upload gets a unique job_id so multiple users can track simultaneously.
active_connections: dict[str, WebSocket] = {}


@router.websocket("/ws/evaluation/{job_id}")
async def evaluation_progress(websocket: WebSocket, job_id: str):
    """
    Frontend connects here after receiving job_id from /calls/upload.
    Stays open and receives step completion events until evaluation finishes.
    """
    await websocket.accept()
    active_connections[job_id] = websocket
    logger.info(f"[WS] Client connected for job {job_id}")

    try:
        # Keep connection alive — frontend closes it when results arrive
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        logger.info(f"[WS] Client disconnected for job {job_id}")
    finally:
        active_connections.pop(job_id, None)


async def send_progress(job_id: str, step: str, status: str, time_taken: float = None):
    """
    Called from calls.py after each pipeline step completes.
    Sends a progress event to the connected frontend client.

    Args:
        job_id: Unique ID for this evaluation job
        step: Pipeline step name (must match PIPELINE_STEPS ids in frontend)
        status: "complete" or "error"
        time_taken: Optional seconds the step took
    """
    websocket = active_connections.get(job_id)
    if not websocket:
        logger.debug(f"[WS] No active connection for job {job_id}, skipping progress event")
        return

    try:
        payload = {"step": step, "status": status}
        if time_taken is not None:
            payload["time"] = round(time_taken, 2)

        await websocket.send_json(payload)
        logger.info(f"[WS] Sent progress: job={job_id}, step={step}, status={status}")
    except Exception as e:
        logger.warning(f"[WS] Failed to send progress to job {job_id}: {e}")
        active_connections.pop(job_id, None)
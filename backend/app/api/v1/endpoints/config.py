from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict

from app.services.evaluation.weights import get_weights, set_weights, validate_weights

router = APIRouter()


class WeightsPayload(BaseModel):
    weights: Dict[str, float]


@router.get("/weights")
async def get_current_weights():
    return {"weights": get_weights()}


@router.post("/weights")
async def update_weights(payload: WeightsPayload):
    if not validate_weights(payload.weights):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Weights must sum to 1.0 — got {sum(payload.weights.values()):.4f}. "
                f"Expected keys: pii_detection, accuracy, completeness, tone, profanity."
            ),
        )
    set_weights(payload.weights)
    return {"weights": get_weights(), "message": "Weights updated successfully."}
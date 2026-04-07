from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict
from app.services.evaluation.weights import get_weights, set_weights, validate_weights, resolve_weights

router = APIRouter()

class WeightsPayload(BaseModel):
    weights: Dict[str, float | str]

@router.get("/weights")
async def get_current_weights():
    return {"weights": get_weights()}

@router.post("/weights")
async def update_weights(payload: WeightsPayload):
    raw = payload.weights
    has_tier_labels = any(isinstance(v, str) for v in raw.values())

    if has_tier_labels:
        try:
            resolved = resolve_weights(raw)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
    else:
        float_weights: Dict[str, float] = {k: float(v) for k, v in raw.items()}
        if not validate_weights(float_weights):
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Weights must sum to 1.0 — got "
                    f"{sum(float_weights.values()):.4f}. "
                    f"Expected keys: pii_detection, accuracy, completeness, "
                    f"tone_analysis, profanity_check, brand_voice_check."
                ),
            )
        resolved = float_weights

    set_weights(resolved)
    return {"weights": get_weights(), "message": "Weights updated successfully."}

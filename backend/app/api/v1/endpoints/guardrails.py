# backend/app/api/v1/endpoints/guardrails.py

"""
Guardrails endpoint - manage guardrail configurations.
TODO: Implement guardrail management.
"""

from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def placeholder():
    """Placeholder endpoint."""
    return {"message": "Guardrails endpoint - coming soon"}
# backend/app/api/v1/endpoints/analytics.py

"""
Analytics endpoint - agent performance metrics.
TODO: Implement analytics.
"""

from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def placeholder():
    """Placeholder endpoint."""
    return {"message": "Analytics endpoint - coming soon"}
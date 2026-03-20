# backend/app/api/v1/endpoints/metrics.py

from fastapi import APIRouter
from app.services.carbon_tracker import get_total_emissions

router = APIRouter()


@router.get("/carbon")
async def get_carbon_metrics():
    """Return running CO₂ emissions tracked by CodeCarbon."""
    return get_total_emissions()

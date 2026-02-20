from fastapi import APIRouter
from app.api.v1.endpoints import analytics, calls, evaluations, guardrails

api_router = APIRouter()

api_router.include_router(
    evaluations.router,
    tags=["evaluations"]
)

api_router.include_router(
    guardrails.router,
    tags=["guardrails"]
)

api_router.include_router(
    calls.router,
    tags=["calls"]
)

api_router.include_router(
    analytics.router,
    tags=["analytics"]
)
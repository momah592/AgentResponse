from fastapi import APIRouter
from app.api.v1.endpoints import evaluations

api_router = APIRouter()

api_router.include_router(
    evaluations.router,
    tags=["evaluations"]
)
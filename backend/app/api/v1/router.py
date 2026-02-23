from fastapi import APIRouter

api_router = APIRouter()

# Import and include routers (only if they exist)
try:
    from app.api.v1.endpoints import evaluations
    api_router.include_router(evaluations.router, tags=["evaluations"])
except ImportError:
    pass

try:
    from app.api.v1.endpoints import guardrails
    api_router.include_router(guardrails.router, tags=["guardrails"])
except ImportError:
    pass

try:
    from app.api.v1.endpoints import calls
    api_router.include_router(calls.router, tags=["calls"])
except ImportError:
    pass

try:
    from app.api.v1.endpoints import analytics
    api_router.include_router(analytics.router, tags=["analytics"])
except ImportError:
    pass
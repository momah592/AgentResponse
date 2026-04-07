# backend/app/api/v1/router.py
from fastapi import APIRouter

api_router = APIRouter()

# Import and include routers (only if they exist)
try:
    from app.api.v1.endpoints import evaluations

    api_router.include_router(
        evaluations.router, prefix="/evaluations", tags=["evaluations"]
    )
except Exception as e:
    print(f"[router] Failed to load evaluations router: {e}")

try:
    from app.api.v1.endpoints import guardrails

    api_router.include_router(
        guardrails.router, prefix="/guardrails", tags=["guardrails"]
    )
except Exception as e:
    print(f"[router] Failed to load guardrails router: {e}")

try:
    from app.api.v1.endpoints import calls

    api_router.include_router(calls.router, prefix="/calls", tags=["calls"])
except Exception as e:
    print(f"[router] Failed to load calls router: {e}")

try:
    from app.api.v1.endpoints import analytics

    api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
except Exception as e:
    print(f"[router] Failed to load analytics router: {e}")

try:
    from app.api.v1.endpoints import ws

    api_router.include_router(ws.router, tags=["websocket"])
except Exception as e:
    print(f"[router] Failed to load websocket router: {e}")

try:
    from app.api.v1.endpoints import config

    api_router.include_router(config.router, prefix="/config", tags=["config"])
except Exception as e:
    print(f"[router] Failed to load config router: {e}")

try:
    from app.api.v1.endpoints import auth

    api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
except Exception as e:
    print(f"[router] Failed to load auth router: {e}")

try:
    from app.api.v1.endpoints import metrics

    api_router.include_router(metrics.router, prefix="/metrics", tags=["metrics"])
except Exception as e:
    print(f"[router] Failed to load metrics router: {e}")

try:
    from app.api.v1.endpoints import reports

    api_router.include_router(reports.router, prefix="/reports", tags=["reports"])
except Exception as e:
    print(f"[router] Failed to load reports router: {e}")

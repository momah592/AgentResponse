from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1.router import api_router

import asyncio
import time
from pathlib import Path

# Create database tables
Base.metadata.create_all(bind=engine)

# Served audio directory
AUDIO_SERVE_DIR = Path("uploads/served")

# Initialize FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="API for evaluating CitiBank call centre AI agent conversations against compliance guardrails",
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url="/docs",  # Swagger UI
    redoc_url="/redoc",
)

# CORS middleware (allow Frontend to call API)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
    ],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.on_event("startup")
async def startup_audio_serving():
    """Create the served audio directory and start the periodic cleanup task."""
    AUDIO_SERVE_DIR.mkdir(parents=True, exist_ok=True)
    asyncio.create_task(_periodic_audio_cleanup())


async def _periodic_audio_cleanup():
    """Sweep uploads/served/ every 30 minutes, deleting files older than 1 hour."""
    while True:
        try:
            cutoff = time.time() - 3600  # 1-hour TTL
            for f in AUDIO_SERVE_DIR.glob("*"):
                if f.is_file() and f.stat().st_mtime < cutoff:
                    f.unlink(missing_ok=True)
        except Exception:
            pass  # Never crash the background loop
        await asyncio.sleep(1800)  # 30 minutes


@app.get("/")
async def root():
    return {
        "message": "Citi Evaluation API",
        "version": settings.VERSION,
        "docs": "/docs",
    }


@app.get(
    "/health",
    summary="Health check endpoint",
    description="Check if the API is running.",
)
async def health_check():
    return {"status": "healthy"}
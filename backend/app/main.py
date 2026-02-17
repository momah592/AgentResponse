from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1.router import api_router

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description = "API for evaluating CitiBank call centre AI agent conversations against compliance guardrails",  
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url="/docs",  # Swagger UI
    redoc_url="/redoc"
)

# CORS middleware (allow Frontend to call API)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix=settings.API_V1_PREFIX)

@app.get("/")
async def root():
    return {
        "message": "Citi Evaluation API",
        "version": settings.VERSION,
        "docs": "/docs"
    }

@app.get("/health", summary="Health check endpoint", description = "Check if the API is running.")
async def health_check():
    return {"status": "healthy"}
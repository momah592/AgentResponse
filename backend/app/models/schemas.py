from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
from datetime import datetime
from enum import Enum


# ACTIVE SCHEMAS (Currently Used)

class GuardrailResultSchema(BaseModel):
    """Schema for individual guardrail evaluation result"""
    passed: bool
    score: float
    severity: str
    reason: str
    pii_found: Optional[list] = None
    missing_elements: Optional[list] = None
    violation_details: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True


class ProcessingTimeSchema(BaseModel):
    """Schema for processing time breakdown"""
    transcription: float
    evaluation: float
    redaction: float
    total: float


class CustomerContextResult(BaseModel):
    """Schema for the informational customer context guardrail result."""
    customer_sentiment: str
    problem_clarity: str
    context_summary: str
    informational: bool = True

    class Config:
        from_attributes = True


class CallEvaluationResponse(BaseModel):
    """Response schema for POST /api/v1/calls/upload endpoint"""
    id: str
    conversation_id: str
    transcript: str
    overall_score: float
    compliance_status: str
    guardrails: Dict[str, GuardrailResultSchema]
    evaluated_at: str
    processing_time: ProcessingTimeSchema
    audio_url: Optional[str] = None
    customer_context: Optional[CustomerContextResult] = None

    class Config:
        from_attributes = True


class ComplianceStatus(str, Enum):
    PASSED = "PASSED"
    FAILED = "FAILED"
    WARNING = "WARNING"


class ConversationInput(BaseModel):
    agent_id: str = Field(..., min_length=1, max_length=50)
    customer_query: str = Field(..., min_length=1)
    agent_response: str = Field(..., min_length=1)
    timestamp: datetime
    source_type: str = "audio"
    full_transcript: Optional[str] = None
    conversation_metadata: Optional[Dict[str, Any]] = None


class EvaluationResponse(BaseModel):
    id: str
    conversation_id: str
    agent_id: str
    overall_score: float
    compliance_status: ComplianceStatus
    guardrail_results: Dict[str, GuardrailResultSchema]
    created_at: datetime
    warning: Optional[str] = None
    audio_url: Optional[str] = None

    class Config:
        from_attributes = True


class EvaluationListItem(BaseModel):
    id: str
    agent_id: str
    overall_score: float
    compliance_status: ComplianceStatus
    created_at: datetime

    class Config:
        from_attributes = True


class EvaluationSummaryItem(BaseModel):
    """Single evaluation row returned inside agent analytics."""
    id: str
    score: float
    status: str
    evaluated_at: str

    class Config:
        from_attributes = True


class EvaluationList(BaseModel):
    """Paginated list of evaluation summaries."""
    items: list[EvaluationSummaryItem]
    page: int = 1
    page_size: int = 10
    total: int


class AgentAnalyticsResponse(BaseModel):
    agent_id: str
    total_evaluations: int
    average_score: float
    compliance_rate: float
    evaluations: EvaluationList


class GlobalEvaluationItem(BaseModel):
    id: str
    agent_id: str
    score: float
    status: str
    evaluated_at: str

    class Config:
        from_attributes = True


class GlobalEvaluationListResponse(BaseModel):
    items: list[GlobalEvaluationItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class GuardrailAverageItem(BaseModel):
    """Average score for a single guardrail."""
    guardrail_name: str
    average_score: float


class AgentGuardrailAveragesResponse(BaseModel):
    """Response schema for GET /analytics/agent/{agent_id}/guardrails"""
    agent_id: str
    guardrail_averages: list[GuardrailAverageItem]


class RecentEvaluationItem(BaseModel):
    id: str
    agent_id: str
    score: float
    status: str
    evaluated_at: str


class DashboardStatsResponse(BaseModel):
    total_evaluations: int
    average_score: float
    compliance_rate: float
    top_agent_id: Optional[str]
    top_agent_score: Optional[float]
    recent_evaluations: list[RecentEvaluationItem]


"""
FUTURE SCHEMAS (Not Currently Used, therefore commented out for now)
class ConversationSchema(BaseModel):
    id: str
    agent_id: str
    customer_query: str
    agent_response: str
    created_at: datetime
    class Config:
        from_attributes = True
"""
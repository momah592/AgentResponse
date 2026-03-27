from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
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
    """Single evaluation row for the agent history table"""

    id: str
    score: float
    status: str
    evaluated_at: str

    class Config:
        from_attributes = True


class EvaluationList(BaseModel):
    items: List[EvaluationSummaryItem]
    total: int


class AgentAnalyticsResponse(BaseModel):
    agent_id: str
    total_evaluations: int
    average_score: float
    compliance_rate: float
    evaluations: EvaluationList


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
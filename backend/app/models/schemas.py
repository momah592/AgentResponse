from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum

class ComplianceStatus(str, Enum):
    PASSED = "PASSED"
    FAILED = "FAILED"

# Request schemas
class ConversationInput(BaseModel):
    agent_id: str = Field(..., min_length=1, max_length=50)
    customer_query: str = Field(..., min_length=1)
    agent_response: str = Field(..., min_length=1)

# Response schemas
class GuardrailResultSchema(BaseModel):
    name: str
    passed: bool
    score: Optional[float] = None
    violation_details: Optional[Dict[str, Any]] = None
    
    class Config:
        from_attributes = True

class ConversationSchema(BaseModel):
    id: str
    agent_id: str
    customer_query: str
    agent_response: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class EvaluationResponse(BaseModel):
    id: str
    conversation_id: str
    conversation: ConversationSchema
    overall_score: float
    compliance_status: ComplianceStatus
    guardrail_results: List[GuardrailResultSchema]
    created_at: datetime
    
    class Config:
        from_attributes = True
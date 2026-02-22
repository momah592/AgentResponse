from sqlalchemy import Column, String, Text, Float, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_id = Column(String(50), nullable=False, index=True)
    full_transcript = Column(Text, nullable=True)
    customer_query = Column(Text, nullable=False)
    agent_response = Column(Text, nullable=False)
    timestamp = Column(DateTime, nullable=False, index=True)
    conversation_metadata = Column(JSON)  
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    evaluations = relationship("Evaluation", back_populates="conversation", cascade="all, delete-orphan")


class Evaluation(Base):
    __tablename__ = "evaluations"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    overall_score = Column(Float, nullable=False)
    compliance_status = Column(String(50), nullable=False)
    evaluation_metadata = Column(JSON)  
    evaluated_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    conversation = relationship("Conversation", back_populates="evaluations")
    guardrail_results = relationship("GuardrailResult", back_populates="evaluation", cascade="all, delete-orphan")

class GuardrailResult(Base):
    __tablename__ = "guardrail_results"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    evaluation_id = Column(String(36), ForeignKey("evaluations.id", ondelete="CASCADE"), nullable=False)
    guardrail_name = Column(String(100), nullable=False, index=True)
    passed = Column(Boolean, nullable=False)
    score = Column(Float, nullable=True)
    severity = Column(String(20))
    violation_details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    evaluation = relationship("Evaluation", back_populates="guardrail_results")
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
    customer_query = Column(Text, nullable=False)
    agent_response = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    evaluations = relationship("Evaluation", back_populates="conversation", cascade="all, delete-orphan")

class Evaluation(Base):
    __tablename__ = "evaluations"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    overall_score = Column(Float, nullable=False)
    compliance_status = Column(String(20), nullable=False)  # PASSED or FAILED
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    conversation = relationship("Conversation", back_populates="evaluations")
    guardrail_results = relationship("GuardrailResult", back_populates="evaluation", cascade="all, delete-orphan")

class GuardrailResult(Base):
    __tablename__ = "guardrail_results"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    evaluation_id = Column(String(36), ForeignKey("evaluations.id", ondelete="CASCADE"), nullable=False)
    guardrail_name = Column(String(100), nullable=False)
    passed = Column(Boolean, nullable=False)
    score = Column(Float, nullable=True)
    violation_details = Column(JSON, nullable=True)
    
    # Relationships
    evaluation = relationship("Evaluation", back_populates="guardrail_results")
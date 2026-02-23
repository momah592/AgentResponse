from sqlalchemy import Column, String, Text, Float, Boolean, DateTime, ForeignKey, JSON, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

# Enums
SourceTypeEnum = Enum("text", "audio", name="source_type_enum")
ComplianceStatusEnum = Enum("PASSED", "FAILED", "WARNING", name="compliance_status_enum")

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_id = Column(String(50), nullable=False, index=True)
    
    # Original fields (legacy)
    customer_query = Column(Text, nullable=False)
    agent_response = Column(Text, nullable=False)
    
    # Enhanced fields
    full_transcript = Column(Text, nullable=True)  # Preserves conversation flow
    source_type = Column(SourceTypeEnum, nullable=False, default="audio")  # Track input type
    timestamp = Column(DateTime, nullable=False, index=True)  # When conversation happened
    conversation_metadata = Column(JSON, nullable=True)  # RESTORED - Flexible storage
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # 1-to-1 relationship
    evaluation = relationship(
        "Evaluation",
        back_populates="conversation",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Evaluation(Base):
    __tablename__ = "evaluations"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(
        String(36),
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,  # Enforces 1-to-1
        index=True,
    )
    overall_score = Column(Float, nullable=False)
    compliance_status = Column(ComplianceStatusEnum, nullable=False, index=True)
    evaluation_metadata = Column(JSON, nullable=True)  # RESTORED - Store full guardrail details
    evaluated_at = Column(DateTime, default=datetime.utcnow)  # RESTORED - When evaluated
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    conversation = relationship("Conversation", back_populates="evaluation")
    guardrail_results = relationship(
        "GuardrailResult",
        back_populates="evaluation",
        cascade="all, delete-orphan",
    )


class GuardrailResult(Base):
    __tablename__ = "guardrail_results"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    evaluation_id = Column(
        String(36),
        ForeignKey("evaluations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    guardrail_name = Column(String(100), nullable=False, index=True)
    passed = Column(Boolean, nullable=False)
    score = Column(Float, nullable=True)
    severity = Column(String(20), nullable=True)  # RESTORED - Track severity level
    violation_details = Column(JSON, nullable=True)  # RESTORED - Keep your naming
    created_at = Column(DateTime, default=datetime.utcnow)  # RESTORED - Track when created
    
    evaluation = relationship("Evaluation", back_populates="guardrail_results")
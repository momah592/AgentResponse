from sqlalchemy import (
    Column,
    String,
    Text,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    JSON,
    Enum,
)
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.core.database import Base


def generate_uuid():
    return str(uuid.uuid4())


# Enums (stored as strings in MySQL)
SourceTypeEnum = Enum("text", "audio", name="source_type_enum")
ComplianceStatusEnum = Enum(
    "PASSED", "FAILED", "WARNING", name="compliance_status_enum"
)
MetricCategoryEnum = Enum("effectiveness", "efficiency", name="metric_category_enum")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_id = Column(String(50), nullable=False, index=True)
    customer_query = Column(Text, nullable=False)
    agent_response = Column(Text, nullable=False)

    transcript = Column(Text, nullable=True)
    source_type = Column(SourceTypeEnum, nullable=False)  # 'text' or 'audio'

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

    # 1-to-1: one evaluation per conversation
    evaluation = relationship(
        "Evaluation",
        back_populates="conversation",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Evaluation(Base):
    __tablename__ = "evaluations"

    id = Column(String(36), primary_key=True, default=generate_uuid)

    # UNIQUE enforces 1 evaluation per conversation
    conversation_id = Column(
        String(36),
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    overall_score = Column(Float, nullable=False)
    compliance_status = Column(ComplianceStatusEnum, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    conversation = relationship("Conversation", back_populates="evaluation")

    guardrail_results = relationship(
        "GuardrailResult",
        back_populates="evaluation",
        cascade="all, delete-orphan",
    )

    metric_results = relationship(
        "MetricResult",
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

    guardrail_name = Column(String(100), nullable=False)
    passed = Column(Boolean, nullable=False)
    score = Column(Float, nullable=True)

    # Spec name: "details"
    details = Column(JSON, nullable=True)

    evaluation = relationship("Evaluation", back_populates="guardrail_results")


class MetricResult(Base):
    __tablename__ = "metric_results"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    evaluation_id = Column(
        String(36),
        ForeignKey("evaluations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    metric_name = Column(String(100), nullable=False)
    score = Column(Float, nullable=False)
    category = Column(MetricCategoryEnum, nullable=False)

    evaluation = relationship("Evaluation", back_populates="metric_results")

"""
Test the full integration: LLM -> Database.
"""

from datetime import datetime

import pytest
import pytest_asyncio
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.services.llm.llm_client import LLMClient
from app.services.evaluation.orchestrator import EvaluationOrchestrator
from app.models.database_models import Base, Conversation, Evaluation, GuardrailResult


@pytest_asyncio.fixture
async def db_session():
    """
    Creates a fresh SQLite database for the integration test.
    """
    engine = create_engine("sqlite:///:memory:")
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.mark.asyncio
async def test_integration(db_session):
    """Test LLM evaluation and database save."""

    print("=" * 60)
    print("INTEGRATION TEST")
    print("=" * 60)

    conversation = """
Customer: I can't access my online banking.
Agent: I'd be happy to help. Can you verify the last 4 digits?
Customer: 5678
Agent: Thank you. I'm unlocking your account now.
    """

    print("\n1. Running orchestrator...")
    llm_client = LLMClient(model="gpt-4o-mini")
    orchestrator = EvaluationOrchestrator(llm_client)

    result = await orchestrator.evaluate(conversation)

    print(f"   Overall score: {result['overall_score']}")
    print(f"   Compliance: {result['compliance_status']}")

    print("\n2. Saving to database...")
    db = db_session

    try:
        conv = Conversation(
            agent_id="TEST001",
            customer_query="Customer: I can't access my online banking.",
            agent_response="Agent: I'd be happy to help...",
            timestamp=datetime.utcnow(),
            conversation_metadata={"test": True},
        )
        db.add(conv)
        db.flush()

        raw_status = result["compliance_status"]

        if raw_status.startswith("FAILED"):
            normalized_status = "FAILED"
        elif raw_status.startswith("PASSED"):
            normalized_status = "PASSED"
        elif raw_status.startswith("WARNING"):
            normalized_status = "WARNING"
        else:
            normalized_status = "FAILED"

        evaluation = Evaluation(
            conversation_id=conv.id,
            overall_score=result["overall_score"],
            compliance_status=normalized_status,
            evaluation_metadata=result["guardrails"],
        )
        db.add(evaluation)
        db.flush()

        for name, data in result["guardrails"].items():
            guardrail = GuardrailResult(
                evaluation_id=evaluation.id,
                guardrail_name=name,
                passed=data.get("passed", False),
                score=data.get("score", 0),
                severity=data.get("severity", "none"),
                violation_details=data,
            )
            db.add(guardrail)

        db.commit()

        print(f"   ✓ Saved! Conversation ID: {conv.id}")

        print("\n3. Verifying data...")
        saved_conv = db.query(Conversation).filter(Conversation.id == conv.id).first()
        saved_eval = (
            db.query(Evaluation).filter(Evaluation.conversation_id == conv.id).first()
        )
        saved_guardrails = (
            db.query(GuardrailResult)
            .filter(GuardrailResult.evaluation_id == saved_eval.id)
            .all()
        )

        assert saved_conv is not None
        assert saved_eval is not None
        assert len(saved_guardrails) == len(result["guardrails"])

        print(f"   ✓ Conversation: {saved_conv.agent_id}")
        print(f"   ✓ Evaluation score: {saved_eval.overall_score}")
        print(f"   ✓ Guardrails saved: {len(saved_guardrails)}")

        print("\n✓ INTEGRATION TEST PASSED!")

    except Exception as e:
        print(f"\n✗ Test failed: {e}")
        db.rollback()
        raise

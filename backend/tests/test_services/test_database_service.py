import os
from datetime import datetime

import pytest
import pytest_asyncio
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")

from app.core.database import Base
from app.models.database_models import (
    Conversation,
    Evaluation,
    GuardrailResult,
    MetricResult,
)
from app.models.schemas import ConversationInput
from app.services.database_service import (
    save_conversation,
    save_evaluation,
    get_evaluation_by_id,
)


@pytest_asyncio.fixture
async def db_session():
    """
    Creates a fresh in-memory SQLite database per test.
    """
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        future=True,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    AsyncSessionLocal = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )

    async with AsyncSessionLocal() as session:
        yield session

    await engine.dispose()


@pytest.mark.asyncio
async def test_save_conversation_creates_row_and_returns_id(db_session: AsyncSession):
    conversation_data = ConversationInput(
        agent_id="agent_1",
        customer_query="Hi",
        agent_response="Hello!",
        timestamp=datetime.utcnow(),
        source_type="audio",
        full_transcript=None,
        conversation_metadata=None,
    )

    conv = await save_conversation(db_session, conversation_data)

    assert conv is not None
    assert conv.id is not None

    res = await db_session.execute(
        select(func.count()).select_from(Conversation).where(Conversation.id == conv.id)
    )
    assert res.scalar_one() == 1


@pytest.mark.asyncio
async def test_save_evaluation_saves_evaluation_guardrails_and_metrics_atomically(
    db_session: AsyncSession,
):

    conversation_data = ConversationInput(
        agent_id="agent_2",
        customer_query="Question",
        agent_response="Answer",
        timestamp=datetime.utcnow(),
        source_type="audio",
        full_transcript="Customer: Question\nAgent: Answer",
        conversation_metadata={"channel": "test"},
    )
    conv = await save_conversation(db_session, conversation_data)

    evaluation_data = {
        "overall_score": 8.5,
        "compliance_status": "PASSED",
        "guardrails": [
            {
                "name": "pii_check",
                "passed": True,
                "score": 1.0,
                "severity": None,
                "violation_details": None,
            },
        ],
        "metrics": [
            {"name": "helpfulness", "score": 0.9, "metric_details": {"note": "good"}},
        ],
    }

    ev = await save_evaluation(db_session, conv.id, evaluation_data)
    assert ev is not None
    assert ev.id is not None

    eval_count = (
        await db_session.execute(select(func.count()).select_from(Evaluation))
    ).scalar_one()
    guard_count = (
        await db_session.execute(select(func.count()).select_from(GuardrailResult))
    ).scalar_one()
    metric_count = (
        await db_session.execute(select(func.count()).select_from(MetricResult))
    ).scalar_one()

    assert eval_count == 1
    assert guard_count == 1
    assert metric_count == 1


@pytest.mark.asyncio
async def test_save_evaluation_is_atomic_rolls_back_on_failure(
    db_session: AsyncSession,
):

    conversation_data = ConversationInput(
        agent_id="agent_3",
        customer_query="Q",
        agent_response="A",
        timestamp=datetime.utcnow(),
        source_type="audio",
        full_transcript=None,
        conversation_metadata=None,
    )
    conv = await save_conversation(db_session, conversation_data)

    evaluation_data_bad = {
        "overall_score": 5.0,
        "compliance_status": "FAILED",
        "guardrails": [
            {
                "name": "safety_check",
                "passed": False,
                "score": 0.2,
                "severity": "high",
                "violation_details": {"x": 1},
            },
        ],
        "metrics": [
            {"score": 0.1},
        ],
    }

    with pytest.raises(RuntimeError):
        await save_evaluation(db_session, conv.id, evaluation_data_bad)

    eval_count = (
        await db_session.execute(select(func.count()).select_from(Evaluation))
    ).scalar_one()
    guard_count = (
        await db_session.execute(select(func.count()).select_from(GuardrailResult))
    ).scalar_one()
    metric_count = (
        await db_session.execute(select(func.count()).select_from(MetricResult))
    ).scalar_one()

    assert eval_count == 0
    assert guard_count == 0
    assert metric_count == 0


@pytest.mark.asyncio
async def test_get_evaluation_by_id_returns_with_related_results_loaded(
    db_session: AsyncSession,
):

    conversation_data = ConversationInput(
        agent_id="agent_4",
        customer_query="Hello",
        agent_response="Hi there",
        timestamp=datetime.utcnow(),
        source_type="audio",
        full_transcript=None,
        conversation_metadata=None,
    )
    conv = await save_conversation(db_session, conversation_data)

    evaluation_data = {
        "overall_score": 9.2,
        "compliance_status": "PASSED",
        "guardrails": [
            {
                "name": "tone_check",
                "passed": True,
                "score": 1.0,
                "severity": None,
                "violation_details": None,
            },
        ],
        "metrics": [
            {"name": "clarity", "score": 0.95, "metric_details": {"why": "clear"}},
        ],
    }
    ev = await save_evaluation(db_session, conv.id, evaluation_data)

    fetched = await get_evaluation_by_id(db_session, ev.id)
    assert fetched is not None
    assert fetched.id == ev.id

    assert len(fetched.guardrail_results) == 1
    assert len(fetched.metric_results) == 1

    await db_session.close()
    assert len(fetched.guardrail_results) == 1
    assert len(fetched.metric_results) == 1

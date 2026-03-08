# backend/tests/test_guardrails/test_profanity_guardrail.py

import pytest

from app.services.evaluation.guardrails import profanity_check
from tests.fixtures.conversations import GOOD_CONVERSATION, PROFANITY_CONVERSATION


@pytest.mark.asyncio
async def test_profanity_passes_good_conversation(llm_client):
    result = await profanity_check.evaluate(GOOD_CONVERSATION, llm_client)
    assert result["passed"] is True


@pytest.mark.asyncio
async def test_profanity_fails_profanity_conversation(llm_client):
    result = await profanity_check.evaluate(PROFANITY_CONVERSATION, llm_client)
    assert result["passed"] is False


@pytest.mark.asyncio
async def test_profanity_returns_required_fields(llm_client):
    result = await profanity_check.evaluate(PROFANITY_CONVERSATION, llm_client)
    for field in ["passed", "score", "reason", "offending_lines"]:
        assert field in result, f"Missing field: {field}"

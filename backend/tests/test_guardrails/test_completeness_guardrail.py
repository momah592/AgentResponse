# backend/tests/test_guardrails/test_completeness_guardrail.py

import pytest

from app.services.evaluation.guardrails import completeness_check
from tests.fixtures.conversations import GOOD_CONVERSATION, BAD_CONVERSATION


@pytest.mark.asyncio
async def test_completeness_passes_good_conversation(llm_client):
    result = await completeness_check.evaluate(GOOD_CONVERSATION, llm_client)
    assert result["passed"] is True


@pytest.mark.asyncio
async def test_completeness_fails_bad_conversation(llm_client):
    result = await completeness_check.evaluate(BAD_CONVERSATION, llm_client)
    assert result["passed"] is False


@pytest.mark.asyncio
async def test_completeness_returns_required_fields(llm_client):
    result = await completeness_check.evaluate(BAD_CONVERSATION, llm_client)
    for field in ["passed", "score", "reason", "offending_lines"]:
        assert field in result, f"Missing field: {field}"

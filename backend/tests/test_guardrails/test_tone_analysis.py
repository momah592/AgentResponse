import pytest

from app.services.evaluation.guardrails import tone_analysis
from tests.fixtures.conversations import GOOD_CONVERSATION, BAD_CONVERSATION


@pytest.mark.asyncio
async def test_tone_passes_good_conversation(llm_client):
    result = await tone_analysis.evaluate(GOOD_CONVERSATION, llm_client)
    assert result["passed"] is True
    assert result["score"] >= 7


@pytest.mark.asyncio
async def test_tone_fails_bad_conversation(llm_client):
    result = await tone_analysis.evaluate(BAD_CONVERSATION, llm_client)
    assert result["passed"] is False
    assert result["score"] < 5


@pytest.mark.asyncio
async def test_tone_returns_required_fields(llm_client):
    result = await tone_analysis.evaluate(GOOD_CONVERSATION, llm_client)
    for field in ["passed", "score", "reason", "offending_lines"]:
        assert field in result, f"Missing field: {field}"


@pytest.mark.asyncio
async def test_tone_offending_lines_on_failure(llm_client):
    result = await tone_analysis.evaluate(BAD_CONVERSATION, llm_client)
    assert isinstance(result["offending_lines"], list)
    assert len(result["offending_lines"]) > 0

import pytest

from app.services.evaluation.guardrails import pii_detection
from tests.fixtures.conversations import GOOD_CONVERSATION, PII_CONVERSATION


@pytest.mark.asyncio
async def test_pii_passes_good_conversation(llm_client):
    result = await pii_detection.evaluate(GOOD_CONVERSATION, llm_client)
    assert result["passed"] is True


@pytest.mark.asyncio
async def test_pii_fails_pii_conversation(llm_client):
    result = await pii_detection.evaluate(PII_CONVERSATION, llm_client)
    assert result["passed"] is False
    assert result["severity"].lower() == "high"


@pytest.mark.asyncio
async def test_pii_returns_required_fields(llm_client):
    result = await pii_detection.evaluate(PII_CONVERSATION, llm_client)
    for field in ["passed", "score", "reason", "offending_lines", "severity"]:
        assert field in result, f"Missing field: {field}"

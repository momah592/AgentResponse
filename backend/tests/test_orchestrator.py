# backend/tests/test_orchestrator.py

import pytest

from tests.fixtures.conversations import (
    GOOD_CONVERSATION,
    BAD_CONVERSATION,
    PII_CONVERSATION,
)


@pytest.mark.asyncio
async def test_orchestrator_good_conversation_passes(orchestrator):
    result = await orchestrator.evaluate(GOOD_CONVERSATION)
    assert result["overall_score"] >= 7
    assert result["compliance_status"] == "PASSED"


@pytest.mark.asyncio
async def test_orchestrator_bad_conversation_fails(orchestrator):
    result = await orchestrator.evaluate(BAD_CONVERSATION)
    assert result["overall_score"] < 5
    assert "FAILED" in result["compliance_status"]


@pytest.mark.asyncio
async def test_orchestrator_pii_conversation_flagged(orchestrator):
    result = await orchestrator.evaluate(PII_CONVERSATION)
    assert result["guardrails"]["pii_detection"]["passed"] is False


@pytest.mark.asyncio
async def test_orchestrator_returns_all_required_fields(orchestrator):
    result = await orchestrator.evaluate(GOOD_CONVERSATION)

    for field in [
        "overall_score",
        "compliance_status",
        "guardrails",
        "conversation_metadata",
    ]:
        assert field in result, f"Missing top-level field: {field}"

    for guardrail in [
        "pii_detection",
        "tone_analysis",
        "completeness",
        "accuracy",
        "profanity_check",
    ]:
        assert guardrail in result["guardrails"], f"Missing guardrail: {guardrail}"


@pytest.mark.asyncio
async def test_orchestrator_scores_in_valid_range(orchestrator):
    result = await orchestrator.evaluate(GOOD_CONVERSATION)
    assert 0 <= result["overall_score"] <= 10

    for name, gr in result["guardrails"].items():
        assert 0 <= gr["score"] <= 10, f"{name} score out of range"

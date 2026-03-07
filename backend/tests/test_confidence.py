# backend/tests/test_confidence.py

import pytest

import app.services.evaluation.guardrails.tone_analysis as tone_analysis
import app.services.evaluation.guardrails.pii_detection as pii_detection
import app.services.evaluation.guardrails.completeness_check as completeness_check
import app.services.evaluation.guardrails.accuracy_check as accuracy_check
import app.services.evaluation.guardrails.profanity_check as profanity_check

from app.services.evaluation.orchestrator import EvaluationOrchestrator


GOOD_CONVERSATION = """
Customer: Hi, I need help logging into my account.
Agent: Of course. I can help with that. Can you tell me what error you are seeing?
Customer: It says my password is incorrect.
Agent: Thanks for confirming. I’ll send a password reset link to your email now. Please use that link to create a new password, then try signing in again.
Customer: Okay, thank you.
Agent: You’re welcome. If you still have trouble after resetting it, please contact us again.
"""


def assert_valid_confidence(result, guardrail_name: str):
    assert "confidence" in result, f"confidence field missing from {guardrail_name}"
    assert isinstance(
        result["confidence"], int
    ), f"{guardrail_name} confidence must be an integer"
    assert 0 <= result["confidence"] <= 100, f"{guardrail_name} confidence out of range"


async def run_prompt_guardrail(prompt: list, llm_client, guardrail_name: str) -> dict:
    response = await llm_client.complete(prompt, force_json=True)

    orchestrator = EvaluationOrchestrator(llm_client)
    result = orchestrator._parse_json(response)

    assert_valid_confidence(result, guardrail_name)
    return result


@pytest.mark.asyncio
async def test_tone_returns_confidence(llm_client):
    prompt = tone_analysis.generate_tone_prompt(GOOD_CONVERSATION)
    await run_prompt_guardrail(prompt, llm_client, "tone_analysis")


@pytest.mark.asyncio
async def test_pii_returns_confidence(llm_client):
    result = await pii_detection.evaluate_pii_directly(GOOD_CONVERSATION, llm_client)
    assert_valid_confidence(result, "pii_detection")


@pytest.mark.asyncio
async def test_completeness_returns_confidence(llm_client):
    prompt = completeness_check.generate_completeness_prompt(GOOD_CONVERSATION)
    await run_prompt_guardrail(prompt, llm_client, "completeness_check")


@pytest.mark.asyncio
async def test_accuracy_returns_confidence(llm_client):
    prompt = accuracy_check.generate_accuracy_prompt(GOOD_CONVERSATION)
    await run_prompt_guardrail(prompt, llm_client, "accuracy_check")


@pytest.mark.asyncio
async def test_profanity_returns_confidence(llm_client):
    prompt = profanity_check.generate_profanity_prompt(GOOD_CONVERSATION)
    await run_prompt_guardrail(prompt, llm_client, "profanity_check")


@pytest.mark.asyncio
async def test_orchestrator_includes_confidence(orchestrator):
    """Confidence must appear in all 5 guardrails in orchestrator output."""
    result = await orchestrator.evaluate(GOOD_CONVERSATION)

    for name, gr in result["guardrails"].items():
        assert_valid_confidence(gr, name)

# backend/tests/test_meta_judge.py

import pytest

from app.services.evaluation.meta_judge import (
    generate_meta_judge_prompt,
    parse_meta_judge_result,
)

from tests.fixtures.conversations import GOOD_CONVERSATION
from app.services.evaluation.orchestrator import (
    MODEL_1_DISPLAY,
    MODEL_2_DISPLAY,
)


# Mock results for testing meta-judge in isolation (no real guardrail call needed)

BOTH_FAIL = {
    "model1": {
        "passed": False,
        "score": 3,
        "reason": "Agent was dismissive",
        "offending_lines": ["Agent: Not my problem"],
    },
    "model2": {
        "passed": False,
        "score": 4,
        "reason": "Agent showed poor empathy",
        "offending_lines": ["Agent: Not my problem"],
    },
}

DISAGREEMENT = {
    "model1": {
        "passed": True,
        "score": 7,
        "reason": "Tone was acceptable overall",
        "offending_lines": [],
    },
    "model2": {
        "passed": False,
        "score": 4,
        "reason": "Agent was too abrupt",
        "offending_lines": ["Agent: Goodbye"],
    },
}


@pytest.mark.asyncio
async def test_meta_judge_agreement(llm_client):

    prompt = generate_meta_judge_prompt(
        "tone_analysis",
        MODEL_1_DISPLAY,
        BOTH_FAIL["model1"],
        MODEL_2_DISPLAY,
        BOTH_FAIL["model2"],
    )

    response = await llm_client.complete(prompt, force_json=True)
    result = parse_meta_judge_result(response)

    assert result["final_passed"] is False
    assert result["agreed"] is True
    assert result["confidence"] >= 70  # Should be high when both agree


@pytest.mark.asyncio
async def test_meta_judge_handles_disagreement(llm_client):

    prompt = generate_meta_judge_prompt(
        "tone_analysis",
        MODEL_1_DISPLAY,
        DISAGREEMENT["model1"],
        MODEL_2_DISPLAY,
        DISAGREEMENT["model2"],
    )

    response = await llm_client.complete(prompt, force_json=True)
    result = parse_meta_judge_result(response)

    assert "final_passed" in result
    assert "reasoning" in result
    assert result["agreed"] is False


@pytest.mark.asyncio
async def test_meta_judge_returns_all_fields(llm_client):

    prompt = generate_meta_judge_prompt(
        "tone_analysis",
        MODEL_1_DISPLAY,
        BOTH_FAIL["model1"],
        MODEL_2_DISPLAY,
        BOTH_FAIL["model2"],
    )

    response = await llm_client.complete(prompt, force_json=True)
    result = parse_meta_judge_result(response)

    for field in ["final_score", "final_passed", "agreed", "reasoning", "confidence"]:
        assert field in result, f"Missing required field: {field}"

    assert 0 <= result["final_score"] <= 10
    assert 0 <= result["confidence"] <= 100


@pytest.mark.asyncio
async def test_orchestrator_meta_judge_in_response(orchestrator):

    result = await orchestrator.evaluate(GOOD_CONVERSATION)

    for guardrail_name, guardrail_data in result["guardrails"].items():
        comparison = guardrail_data.get("model_comparison", {})

        assert "meta_judge" in comparison, (
            f"meta_judge missing from {guardrail_name} model_comparison"
        )

        meta = comparison["meta_judge"]

        assert "final_passed" in meta
        assert "final_score" in meta
        assert "agreed" in meta
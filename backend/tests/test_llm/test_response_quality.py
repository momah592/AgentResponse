# backend/tests/test_llm/test_response_quality.py

import pytest
import json
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.metrics.response_quality import (
    generate_response_quality_prompt,
    parse_response_quality_result,
    TEST_CASES
)
from tests.fixtures.conversations import GOOD_CONVERSATION, BAD_CONVERSATION

REQUIRED_METRIC_FIELDS = ["score", "reason", "offending_lines"]


@pytest.fixture
def llm_client():
    return LLMClient(model="gpt-4o-mini")


@pytest.mark.asyncio
@pytest.mark.parametrize("test_case", TEST_CASES, ids=[tc['name'] for tc in TEST_CASES])
async def test_response_quality_evaluation(llm_client, test_case):
    """Test response quality metric with predefined test cases."""
    # Print test header
    print(f"\n{'='*70}")
    print(f"TEST: {test_case['name']}")
    print(f"{'='*70}")

    # Generate prompt
    messages = generate_response_quality_prompt(test_case['conversation'])

    # Call LLM
    response = await llm_client.complete(messages, force_json=True)

    # Print AI's raw response
    print(f"\nAI Response (raw JSON):")
    print(response)

    # Parse response
    result = parse_response_quality_result(response)

    # Print parsed details
    print(f"\n Evaluation Result:")
    for metric_name in ["relevance", "clarity", "conciseness"]:
        print(f"   {metric_name.capitalize()} Score: {result[metric_name]['score']}/10")
        print(f"   {metric_name.capitalize()} Reason: {result[metric_name]['reason']}")
        print(f"   {metric_name.capitalize()} Offending Lines: {result[metric_name]['offending_lines']}")
    print(f"   Confidence: {result['confidence']}")

    # Show expectations
    expected = test_case['expected_outcome']
    min_score, max_score = expected['expected_score_range']
    print(f"\nExpected Range: {min_score}-{max_score}")

    # Verify all required fields are present
    for metric_name in ["relevance", "clarity", "conciseness"]:
        assert metric_name in result, f"Missing metric: {metric_name}"
        for field in REQUIRED_METRIC_FIELDS:
            assert field in result[metric_name], f"Missing {field} in {metric_name}"

    # Check all scores are in valid range
    for metric_name in ["relevance", "clarity", "conciseness"]:
        score = result[metric_name]["score"]
        assert 0 <= score <= 10, f"{metric_name} score {score} out of valid range 0-10"

    # Check average score is within expected range
    avg_score = sum(result[m]["score"] for m in ["relevance", "clarity", "conciseness"]) / 3
    assert min_score <= avg_score <= max_score, \
        f"Average score {avg_score:.1f} not in expected range {min_score}-{max_score}"

    print(f"✓ Test assertions passed!\n")


@pytest.mark.asyncio
async def test_response_quality_good_conversation(llm_client):
    """Good conversation should score >= 6 on all three metrics."""
    print(f"\n{'='*70}")
    print(f"TEST: Good conversation fixture")
    print(f"{'='*70}")

    prompt = generate_response_quality_prompt(GOOD_CONVERSATION)
    response = await llm_client.complete(prompt, force_json=True)
    result = parse_response_quality_result(response)

    print(f"\nAI Response (raw JSON):")
    print(response)

    assert result["relevance"]["score"] >= 6
    assert result["clarity"]["score"] >= 6
    assert result["conciseness"]["score"] >= 6

    print(f"✓ Test assertions passed!\n")


@pytest.mark.asyncio
async def test_response_quality_returns_all_fields(llm_client):
    """All three metrics must always include score, reason and offending_lines."""
    prompt = generate_response_quality_prompt(GOOD_CONVERSATION)
    response = await llm_client.complete(prompt, force_json=True)
    result = parse_response_quality_result(response)

    for metric_name in ["relevance", "clarity", "conciseness"]:
        assert metric_name in result, f"Missing metric: {metric_name}"
        for field in REQUIRED_METRIC_FIELDS:
            assert field in result[metric_name], f"Missing {field} in {metric_name}"

    print(f"✓ Test assertions passed!\n")


@pytest.mark.asyncio
async def test_response_quality_scores_in_range(llm_client):
    """All scores must be between 0 and 10."""
    prompt = generate_response_quality_prompt(GOOD_CONVERSATION)
    response = await llm_client.complete(prompt, force_json=True)
    result = parse_response_quality_result(response)

    for metric_name in ["relevance", "clarity", "conciseness"]:
        score = result[metric_name]["score"]
        assert 0 <= score <= 10, f"{metric_name} score {score} out of range"

    print(f"✓ Test assertions passed!\n")
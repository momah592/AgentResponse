# backend/tests/test_resolution.py

import pytest
import asyncio
import json
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.metrics.resolution_estimator import (
    generate_resolution_prompt,
    parse_resolution_result,
    TEST_CASES,
)


@pytest.fixture
def llm_client():
    return LLMClient(model="gpt-4o-mini")


@pytest.mark.asyncio
@pytest.mark.parametrize("test_case", TEST_CASES, ids=[tc["name"] for tc in TEST_CASES])
async def test_resolution_evaluation(llm_client, test_case):
    """Test resolution metric with predefined test cases."""
    # Print test header
    print(f"\n{'='*70}")
    print(f"TEST: {test_case['name']}")
    print(f"{'='*70}")

    # Generate prompt
    messages = generate_resolution_prompt(test_case["conversation"])

    # Call LLM
    response = await llm_client.complete(messages, force_json=True)

    # Print AI's raw response
    print(f"\nAI Response (raw JSON):")
    print(response)

    # Parse response
    result = parse_resolution_result(response)

    # Print parsed details
    print(f"\n Evaluation Result:")
    print(f"   Resolution Success: {result['resolution_success']}")
    print(f"   Resolution Score:   {result['resolution_score']}/10")
    print(f"   Initial Issue:      {result['initial_issue']}")
    print(f"   Resolution Summary: {result['resolution_summary']}")
    print(f"   End Sentiment:      {result['customer_end_sentiment']}")
    print(f"   Confidence:         {result['confidence']}")

    # Show expectations
    expected = test_case["expected_outcome"]
    min_score, max_score = expected["expected_score_range"]
    print(
        f"\nExpected Range: {min_score}-{max_score}, Should Resolve: {expected['resolution_success']}"
    )

    # Verify all required fields are present
    for field in [
        "resolution_success",
        "resolution_score",
        "initial_issue",
        "resolution_summary",
        "customer_end_sentiment",
        "confidence",
    ]:
        assert field in result, f"Missing field: {field}"

    # Check score is in valid range
    assert (
        0 <= result["resolution_score"] <= 10
    ), f"Score {result['resolution_score']} out of valid range 0-10"

    # Check sentiment is a valid value
    assert result["customer_end_sentiment"] in [
        "satisfied",
        "neutral",
        "frustrated",
        "escalated",
    ], f"Unexpected sentiment: {result['customer_end_sentiment']}"

    # Check expectations
    assert (
        min_score <= result["resolution_score"] <= max_score
    ), f"Score {result['resolution_score']} not in expected range {min_score}-{max_score}"

    expected_success = expected["resolution_success"]

    if isinstance(expected_success, (list, tuple, set)):
        assert (
            result["resolution_success"] in expected_success
        ), f"Expected resolution_success in {expected_success}, got {result['resolution_success']}"
    else:
        assert (
            result["resolution_success"] == expected_success
        ), f"Expected resolution_success={expected_success}, got {result['resolution_success']}"

    print(f"✓ Test assertions passed!\n")

import pytest
import json
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.guardrails.customer_context import (
    generate_customer_context_prompt,
    parse_customer_context_result,
    TEST_CASES
)

@pytest.fixture
def llm_client():
    return LLMClient(model="gpt-4o-mini")

@pytest.mark.asyncio
@pytest.mark.parametrize("test_case", TEST_CASES, ids=[tc["name"] for tc in TEST_CASES])
async def test_customer_context_evaluation(llm_client, test_case):
    """Test customer context guardrail with predefined test cases."""
    print(f"\n{'='*70}")
    print(f"TEST: {test_case['name']}")
    print(f"{'='*70}")

    # Generate prompt
    messages = generate_customer_context_prompt(test_case["conversation"])

    # Call LLM
    response = await llm_client.complete(messages)

    print("\nAI Response (raw JSON):")
    print(response)

    # Parse result
    result = parse_customer_context_result(response)

    print("\nEvaluation Result:")
    print(f"   Customer Sentiment: {result['customer_sentiment']}")
    print(f"   Problem Clarity:    {result['problem_clarity']}")
    print(f"   Context Summary:    {result['context_summary']}")
    print(f"   Informational:      {result['informational']}")

    expected = test_case["expected_outcome"]
    print(f"\nExpected Sentiment: {expected['expected_sentiment']}, Expected Clarity: {expected['expected_clarity']}")
    print(f"Reason: {expected['reason']}")

    # Verify structure
    assert "customer_sentiment" in result
    assert "problem_clarity" in result
    assert "context_summary" in result
    assert "informational" in result

    # Verify valid enum values
    assert result["customer_sentiment"] in ("cooperative", "neutral", "hostile"), \
        f"Unexpected sentiment value: {result['customer_sentiment']}"
    assert result["problem_clarity"] in ("clear", "vague", "incoherent"), \
        f"Unexpected clarity value: {result['problem_clarity']}"

    # informational must always be True
    assert result["informational"] is True, \
        "informational flag must always be True"

    # Check expectations
    assert result["customer_sentiment"] == expected["expected_sentiment"], \
        f"Expected sentiment={expected['expected_sentiment']}, got {result['customer_sentiment']}"
    assert result["problem_clarity"] == expected["expected_clarity"], \
        f"Expected clarity={expected['expected_clarity']}, got {result['problem_clarity']}"

    print("✓ Test assertions passed!\n")
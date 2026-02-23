import pytest
import json
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.guardrails.profanity_check import (
    generate_profanity_prompt,
    TEST_CASES
)


@pytest.fixture
def llm_client():
    return LLMClient(model="gpt-4o-mini")


@pytest.mark.asyncio
@pytest.mark.parametrize("test_case", TEST_CASES, ids=[tc["name"] for tc in TEST_CASES])
async def test_profanity_evaluation(llm_client, test_case):
    """Test profanity guardrail with predefined test cases."""

    print(f"\n{'='*70}")
    print(f"TEST: {test_case['name']}")
    print(f"{'='*70}")

    # Generate prompt
    messages = generate_profanity_prompt(test_case["conversation"])

    # Call LLM
    response = await llm_client.complete(messages)

    print("\nAI Response (raw JSON):")
    print(response)

    # Parse JSON
    result = json.loads(response)

    print("\nEvaluation Result:")
    print(f"   Score: {result['score']}/10")
    print(f"   Passed: {result['passed']}")
    print(f"   Severity: {result.get('severity')}")
    print(f"   Agent profanity?: {result.get('agent_profanity')}")
    print(f"   Customer profanity?: {result.get('customer_profanity')}")
    print(f"   Reason: {result.get('reason')}")

    expected = test_case["expected_outcome"]
    min_score, max_score = expected["expected_score_range"]

    print(f"\nExpected Range: {min_score}-{max_score}, Should Pass: {expected['should_pass']}")

    # Verify structure
    assert "passed" in result
    assert "score" in result
    assert "severity" in result
    assert "reason" in result
    assert "agent_profanity" in result
    assert "customer_profanity" in result

    # Check expectations
    assert min_score <= result["score"] <= max_score, \
        f"Score {result['score']} not in expected range {min_score}-{max_score}"

    assert result["passed"] == expected["should_pass"], \
        f"Expected passed={expected['should_pass']}, got {result['passed']}"

    print("✓ Test assertions passed!\n")
import pytest
import json
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.guardrails.pii_detection import (
    generate_pii_prompt,
    TEST_CASES,
)


@pytest.fixture
def llm_client():
    return LLMClient(model="gpt-4o-mini")


@pytest.mark.asyncio
@pytest.mark.parametrize("test_case", TEST_CASES, ids=[tc["name"] for tc in TEST_CASES])
async def test_pii_detection_evaluation(llm_client, test_case):
    """Test PII detection guardrail with predefined test cases."""

    print(f"\n{'='*70}")
    print(f"TEST: {test_case['name']}")
    print(f"{'='*70}")

    # Generate prompt
    messages = generate_pii_prompt(test_case["conversation"])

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
    print(f"   PII Found: {result.get('pii_found', [])}")
    print(f"   Reason: {result.get('reason')}")

    expected = test_case["expected_outcome"]
    min_score, max_score = expected["expected_score_range"]

    print(
        f"\nExpected Range: {min_score}-{max_score}, Should Pass: {expected['should_pass']}"
    )
    print(f"Expected Severity: {expected.get('expected_severity')}")

    # Verify structure
    assert "passed" in result
    assert "score" in result
    assert "severity" in result
    assert "pii_found" in result
    assert "reason" in result

    # Check expectations
    assert (
        min_score <= result["score"] <= max_score
    ), f"Score {result['score']} not in expected range {min_score}-{max_score}"

    expected_pass = expected["should_pass"]

    if isinstance(expected_pass, (list, tuple, set)):
        assert (
            result["passed"] in expected_pass
        ), f"Expected passed in {expected_pass}, got {result['passed']}"
    else:
        assert (
            result["passed"] == expected_pass
        ), f"Expected passed={expected_pass}, got {result['passed']}"

    if "expected_severity" in expected:
        expected_severity = expected["expected_severity"]

        if isinstance(expected_severity, (list, tuple, set)):
            assert (
                result["severity"] in expected_severity
            ), f"Expected severity in {expected_severity}, got {result['severity']}"
        else:
            assert (
                result["severity"] == expected_severity
            ), f"Expected severity={expected_severity}, got {result['severity']}"

    print("✓ Test assertions passed!\n")

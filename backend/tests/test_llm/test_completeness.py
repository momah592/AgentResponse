import pytest
import asyncio
import json
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.guardrails.completeness_check import (
    generate_completeness_prompt,
    TEST_CASES
)


@pytest.fixture
def llm_client():
    return LLMClient(model="gpt-4o-mini")


@pytest.mark.asyncio
@pytest.mark.parametrize("test_case", TEST_CASES, ids=[tc['name'] for tc in TEST_CASES])
async def test_completeness_evaluation(llm_client, test_case):
    """Test completeness guardrail with predefined test cases."""
    
    # Print test header
    print(f"\n{'='*70}")
    print(f"TEST: {test_case['name']}")
    print(f"{'='*70}")
    
    # Generate prompt
    messages = generate_completeness_prompt(test_case['conversation'])
    
    # Call LLM
    response = await llm_client.complete(messages)
    
    # Print AI's raw response
    print(f"\nAI Response (raw JSON):")
    print(response)
    
    # Parse response
    result = json.loads(response)
    
    # Print parsed details
    print(f"\n Evaluation Result:")
    print(f"   Score: {result['score']}/10")
    print(f"   Passed: {result['passed']}")
    print(f"   Reason: {result['reason']}")
    print(f"   Missing Elements: {result.get('missing_elements', [])}")
    print(f"   Multi-part?: {result.get('multi_part_question', False)}")
    
    # Show expectations
    expected = test_case['expected_outcome']
    min_score, max_score = expected['expected_score_range']
    print(f"\nExpected Range: {min_score}-{max_score}, Should Pass: {expected['should_pass']}")
    
    # Verify structure
    assert 'passed' in result
    assert 'score' in result
    assert 'reason' in result
    assert 'missing_elements' in result
    
    # Check expectations
    assert min_score <= result['score'] <= max_score, \
        f"Score {result['score']} not in expected range {min_score}-{max_score}"
    
    assert result['passed'] == expected['should_pass'], \
        f"Expected passed={expected['should_pass']}, got {result['passed']}"
    
    print(f"✓ Test assertions passed!\n")
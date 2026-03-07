"""
Quick test to verify all guardrail modules can be imported.
"""

from app.services.evaluation.guardrails import (
    tone_analysis,
    completeness_check,
    accuracy_check,
    profanity_check,
    pii_redactor,
)


def test_imports():
    """Test that guardrail modules import correctly."""
    assert tone_analysis is not None
    assert completeness_check is not None
    assert accuracy_check is not None
    assert profanity_check is not None
    assert pii_redactor is not None


def test_completeness_prompt_generation():
    """Test completeness prompt generation returns expected structure."""
    test_conversation = "Customer: Test\nAgent: Response"
    prompt = completeness_check.generate_completeness_prompt(test_conversation)

    assert isinstance(prompt, list)
    assert len(prompt) == 2
    assert prompt[0]["role"] == "system"
    assert prompt[1]["role"] == "user"
    assert test_conversation in prompt[1]["content"]


def test_completeness_has_test_cases():
    """Test completeness module includes test cases."""
    assert hasattr(completeness_check, "TEST_CASES")
    assert len(completeness_check.TEST_CASES) > 0

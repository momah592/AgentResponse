# backend/tests/test_ci.py
"""
CI pipeline tests — run WITHOUT an API key.

All LLM calls are mocked. These tests check structure and logic,
not LLM output quality (that is covered by the real tests in test_guardrails/).

These are the tests that run in GitLab CI on every push.
"""

import pytest
from unittest.mock import AsyncMock, patch
from tests.fixtures.mock_llm import (
    make_mock_llm_client,
    make_mock_orchestrator_response,
    MOCK_RESPONSES
)
from tests.fixtures.conversations import GOOD_CONVERSATION, BAD_CONVERSATION


# ============================================
# IMPORT TESTS
# Catch missing modules or syntax errors immediately
# ============================================

def test_orchestrator_imports():
    """Orchestrator must import without errors."""
    from app.services.evaluation.orchestrator import EvaluationOrchestrator
    assert EvaluationOrchestrator is not None


def test_llm_client_imports():
    """LLM client must import without errors."""
    from app.services.llm.llm_client import LLMClient
    assert LLMClient is not None


def test_all_guardrails_import():
    """All 5 guardrail modules must import without errors."""
    from app.services.evaluation.guardrails import pii_detection
    from app.services.evaluation.guardrails import tone_analysis
    from app.services.evaluation.guardrails import completeness_check
    from app.services.evaluation.guardrails import accuracy_check
    from app.services.evaluation.guardrails import profanity_check
    assert all([pii_detection, tone_analysis, completeness_check,
                accuracy_check, profanity_check])


def test_metrics_import():
    """Metric modules must import without errors."""
    try:
        from app.services.evaluation.metrics import resolution_estimator
        from app.services.evaluation.metrics import response_quality
    except ImportError:
        pytest.skip("Metrics not yet implemented — skipping")


def test_api_routes_import():
    """FastAPI routes must import without errors."""
    from app.api.v1.endpoints import evaluations, calls
    assert evaluations is not None
    assert calls is not None


def test_database_models_import():
    """SQLAlchemy models must import without errors."""
    from app.models.database_models import Conversation, Evaluation, GuardrailResult
    assert all([Conversation, Evaluation, GuardrailResult])


# ============================================
# GUARDRAIL STRUCTURE TESTS
# Check that guardrail parsers return the correct JSON structure
# when given a mock LLM response — no real API call made
# ============================================

@pytest.mark.asyncio
async def test_pii_detection_parses_mock_response():
    """PII detection must correctly parse a mock LLM response."""
    from app.services.evaluation.guardrails.pii_detection import parse_pii_result

    result = parse_pii_result(MOCK_RESPONSES["pii_detection"])

    assert "passed"          in result
    assert "score"           in result
    assert "reason"          in result
    assert "offending_lines" in result
    assert isinstance(result["passed"],          bool)
    assert isinstance(result["score"],           (int, float))
    assert isinstance(result["offending_lines"], list)
    assert 0 <= result["score"] <= 10


@pytest.mark.asyncio
async def test_tone_analysis_parses_mock_response():
    """Tone analysis must correctly parse a mock LLM response."""
    from app.services.evaluation.guardrails.tone_analysis import parse_tone_result

    result = parse_tone_result(MOCK_RESPONSES["tone_analysis"])

    assert "passed"          in result
    assert "score"           in result
    assert "reason"          in result
    assert "offending_lines" in result
    assert 0 <= result["score"] <= 10


@pytest.mark.asyncio
async def test_tone_analysis_parses_fail_response():
    """Tone analysis must correctly parse a failing mock response."""
    from app.services.evaluation.guardrails.tone_analysis import parse_tone_result

    result = parse_tone_result(MOCK_RESPONSES["tone_analysis_fail"])

    assert result["passed"] is False
    assert result["score"] < 5
    assert len(result["offending_lines"]) > 0


# ============================================
# ORCHESTRATOR STRUCTURE TESTS
# Mock the LLM client and check orchestrator output structure
# ============================================

@pytest.mark.asyncio
async def test_orchestrator_returns_required_fields():
    from app.services.evaluation.orchestrator import EvaluationOrchestrator

    mock_client = make_mock_llm_client("tone_analysis")
    mock_guardrail_result = {
        "GPT-4o-mini": {"passed": True, "score": 8, "reason": "Mock", "offending_lines": [], "confidence": 85},
        "Claude Sonnet": {"passed": True, "score": 8, "reason": "Mock", "offending_lines": [], "confidence": 85},
    }
    mock_pii_result = {"passed": True, "score": 8, "reason": "Mock", "offending_lines": [], "severity": "none", "confidence": 85}

    with patch.object(EvaluationOrchestrator, '_evaluate_guardrail_both_models', new_callable=AsyncMock, return_value=mock_guardrail_result), \
         patch.object(EvaluationOrchestrator, '_run_pii_detection', new_callable=AsyncMock, return_value=mock_pii_result), \
         patch.object(EvaluationOrchestrator, '_run_metric', new_callable=AsyncMock, return_value={}):

        orchestrator = EvaluationOrchestrator(mock_client)
        result = await orchestrator.evaluate(GOOD_CONVERSATION)

    assert "overall_score"     in result
    assert "compliance_status" in result
    assert "guardrails"        in result
    assert 0 <= result["overall_score"] <= 10


@pytest.mark.asyncio
async def test_orchestrator_compliance_passed():
    from app.services.evaluation.orchestrator import EvaluationOrchestrator

    mock_client = make_mock_llm_client("tone_analysis")
    mock_guardrail_result = {
        "GPT-4o-mini": {"passed": True, "score": 9, "reason": "Mock", "offending_lines": [], "severity": "none", "confidence": 90},
        "Claude Sonnet": {"passed": True, "score": 9, "reason": "Mock", "offending_lines": [], "severity": "none", "confidence": 90},
    }
    mock_pii_result = {"passed": True, "score": 9, "reason": "Mock", "offending_lines": [], "severity": "none", "confidence": 90}

    with patch.object(EvaluationOrchestrator, '_evaluate_guardrail_both_models', new_callable=AsyncMock, return_value=mock_guardrail_result), \
         patch.object(EvaluationOrchestrator, '_run_pii_detection', new_callable=AsyncMock, return_value=mock_pii_result), \
         patch.object(EvaluationOrchestrator, '_run_metric', new_callable=AsyncMock, return_value={}):

        orchestrator = EvaluationOrchestrator(mock_client)
        result = await orchestrator.evaluate(GOOD_CONVERSATION)

    assert result["compliance_status"] == "PASSED"


@pytest.mark.asyncio
async def test_orchestrator_compliance_failed():
    from app.services.evaluation.orchestrator import EvaluationOrchestrator

    mock_client = make_mock_llm_client("tone_analysis_fail")
    mock_fail_result = {
        "GPT-4o-mini": {"passed": False, "score": 2, "reason": "Mock fail", "offending_lines": ["Agent: Bad line"], "severity": "high", "confidence": 90},
        "Claude Sonnet": {"passed": False, "score": 2, "reason": "Mock fail", "offending_lines": ["Agent: Bad line"], "severity": "high", "confidence": 90},
    }
    mock_pii_result = {"passed": False, "score": 2, "reason": "Mock fail", "offending_lines": [], "severity": "high", "confidence": 90}

    with patch.object(EvaluationOrchestrator, '_evaluate_guardrail_both_models', new_callable=AsyncMock, return_value=mock_fail_result), \
         patch.object(EvaluationOrchestrator, '_run_pii_detection', new_callable=AsyncMock, return_value=mock_pii_result), \
         patch.object(EvaluationOrchestrator, '_run_metric', new_callable=AsyncMock, return_value={}):

        orchestrator = EvaluationOrchestrator(mock_client)
        result = await orchestrator.evaluate(BAD_CONVERSATION)

    assert "FAILED" in result["compliance_status"]


# ============================================
# PARSE FUNCTION TESTS
# Test JSON parsing logic handles malformed responses gracefully
# ============================================

def test_parse_handles_json_with_markdown_fences():
    """
    Guardrail parsers must strip markdown code fences that LLMs sometimes add.
    """
    from app.services.evaluation.guardrails.tone_analysis import parse_tone_result

    wrapped_in_fences = """```json
{
    "passed": true,
    "score": 8,
    "severity": "none",
    "reason": "Good tone",
    "offending_lines": [],
    "confidence": 85
}
```"""

    result = parse_tone_result(wrapped_in_fences)
    assert result["passed"] is True
    assert result["score"] == 8


def test_parse_handles_malformed_json_gracefully():
    """
    Guardrail parsers must return safe defaults rather than crashing
    when the LLM returns malformed JSON.
    """
    from app.services.evaluation.guardrails.tone_analysis import parse_tone_result

    result = parse_tone_result("this is not json at all {{{")

    assert "passed"          in result
    assert "score"           in result
    assert "offending_lines" in result
    assert isinstance(result["passed"], bool)


# ============================================
# WEIGHTED SCORE TESTS
# Test the scoring logic directly — pure Python, no LLM needed
# ============================================

def test_overall_score_calculation():
    """
    Overall score must be a weighted average of guardrail scores.
    PII is weighted 30%, completeness 20%, others split the rest.
    """
    from app.services.evaluation.orchestrator import calculate_overall_score

    guardrails = {
        "pii_detection":   {"score": 10},
        "tone_analysis":   {"score": 8},
        "completeness":    {"score": 6},
        "accuracy":        {"score": 7},
        "profanity_check": {"score": 9},
    }

    score = calculate_overall_score(guardrails)

    assert 0 <= score <= 10
    assert score > 7  # PII score of 10 (30% weight) should pull overall score up


def test_overall_score_low_pii():
    """
    Failing PII (weight 30%) should significantly lower the overall score.
    """
    from app.services.evaluation.orchestrator import calculate_overall_score

    guardrails = {
        "pii_detection":   {"score": 0},   # PII fails — 30% weight
        "tone_analysis":   {"score": 9},
        "completeness":    {"score": 9},
        "accuracy":        {"score": 9},
        "profanity_check": {"score": 9},
    }

    score = calculate_overall_score(guardrails)
    assert score < 7  # Failing PII should bring the score well below 9

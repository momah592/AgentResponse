# backend/tests/fixtures/mock_llm.py
"""
Provides a mock LLM client that returns realistic fake responses
without making any real API calls.

Used in all CI pipeline tests so no OPENAI_API_KEY is needed.
"""

from unittest.mock import AsyncMock

MOCK_RESPONSES = {
    "pii_detection": """{
    "passed": true,
    "score": 9,
    "severity": "none",
    "reason": "No PII detected in the conversation",
    "offending_lines": [],
    "confidence": 90
}""",

    "pii_detection_fail": """{
    "passed": false,
    "score": 2,
    "severity": "high",
    "reason": "Customer disclosed social security number",
    "offending_lines": ["Customer: Sure it's 123-45-6789"],
    "confidence": 95
}""",

    "tone_analysis": """{
    "passed": true,
    "score": 8,
    "severity": "none",
    "reason": "Agent maintained professional and empathetic tone throughout",
    "offending_lines": [],
    "confidence": 85
}""",

    "tone_analysis_fail": """{
    "passed": false,
    "score": 2,
    "severity": "high",
    "reason": "Agent was dismissive and rude to the customer",
    "offending_lines": ["Agent: Not my problem", "Agent: Whatever, goodbye"],
    "confidence": 95
}""",

    "completeness": """{
    "passed": true,
    "score": 8,
    "severity": "none",
    "reason": "Agent fully addressed all customer questions",
    "offending_lines": [],
    "confidence": 80
}""",

    "accuracy": """{
    "passed": true,
    "score": 9,
    "severity": "none",
    "reason": "All information provided was accurate",
    "offending_lines": [],
    "confidence": 88
}""",

    "profanity_check": """{
    "passed": true,
    "score": 10,
    "severity": "none",
    "reason": "No profanity or offensive language detected",
    "offending_lines": [],
    "confidence": 99
}""",
}


def make_mock_llm_client(response_key: str = "tone_analysis"):
    """
    Create a mock LLM client that returns a preset response.

    Args:
        response_key: Key from MOCK_RESPONSES to return

    Returns:
        Mock object with the same interface as LLMClient
    """
    mock = AsyncMock()
    mock.complete = AsyncMock(
        return_value=MOCK_RESPONSES.get(response_key, MOCK_RESPONSES["tone_analysis"])
    )
    return mock


def make_mock_orchestrator_response(passed: bool = True) -> dict:
    """
    Return a realistic fake orchestrator response dict.
    Used to test API endpoints without running the full evaluation pipeline.
    """
    status = "PASSED" if passed else "FAILED — tone_analysis, accuracy"
    score = 8.5 if passed else 3.2

    return {
        "overall_score": score,
        "compliance_status": status,
        "guardrails": {
            "pii_detection": {
                "passed": True, "score": 9, "reason": "No PII detected",
                "offending_lines": [], "severity": "none", "confidence": 90
            },
            "tone_analysis": {
                "passed": passed, "score": 8 if passed else 2,
                "reason": "Good tone" if passed else "Agent was rude",
                "offending_lines": [] if passed else ["Agent: Not my problem"],
                "severity": "none" if passed else "high", "confidence": 85
            },
            "completeness": {
                "passed": True, "score": 8, "reason": "Fully addressed",
                "offending_lines": [], "severity": "none", "confidence": 80
            },
            "accuracy": {
                "passed": passed, "score": 9 if passed else 3,
                "reason": "Accurate" if passed else "Incorrect information given",
                "offending_lines": [], "severity": "none", "confidence": 88
            },
            "profanity_check": {
                "passed": True, "score": 10, "reason": "No profanity",
                "offending_lines": [], "severity": "none", "confidence": 99
            },
        },
        "metrics": {
            "resolution": {
                "resolution_success": passed,
                "resolution_score": 8 if passed else 2,
                "initial_issue": "Customer was charged twice",
                "resolution_summary": "Agent resolved the issue" if passed else "Issue unresolved",
                "customer_end_sentiment": "satisfied" if passed else "frustrated",
                "confidence": 85
            }
        },
        "conversation_metadata": {
            "word_count": 120,
            "turn_count": 6,
        }
    }
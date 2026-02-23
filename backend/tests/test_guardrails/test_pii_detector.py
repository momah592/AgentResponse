import pytest
import os
from app.services.evaluation.guardrails.pii_detector import redact_file

FIXTURE_PATH = os.path.join(os.path.dirname(__file__), "..", "fixtures", "sample_transcript.txt")


def test_redact_file_removes_pii():
    """Test that redact_file detects and redacts known PII from a transcript."""
    result = redact_file(
        FIXTURE_PATH,
        output_path="/tmp/redacted_output.txt",
        use_llm=False
    )

    assert result is not None

    # The original PII should not appear in the redacted output
    assert "1234567890" not in result
    assert "johnsmith@email.com" not in result
    assert "555-123-4567" not in result


def test_redact_file_preserves_non_pii():
    """Test that non-PII content is preserved."""
    result = redact_file(
        FIXTURE_PATH,
        output_path="/tmp/redacted_output.txt",
        use_llm=False
    )

    assert "Hello, how can I help you today?" in result
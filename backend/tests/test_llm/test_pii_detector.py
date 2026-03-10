from app.services.evaluation.guardrails.pii_redactor import redact_file


def test_redact_file_runs_on_fixture():
    result = redact_file(
        "tests/fixtures/sample_transcript.txt",
        output_path="/tmp/transcript.txt",
        use_llm=False,
    )

    assert result is not None
    assert isinstance(result, str)

from app.services.evaluation.guardrails.call_validator import validate_call_transcript


def test_valid_transcript_passes():
    transcript = """Agent: Hello, how can I help you today?
Customer: I can't access my account.
Agent: I can help with that. Can you verify your date of birth?
Customer: Sure, it's the 12th of March 1990."""
    assert validate_call_transcript(transcript) is None


def test_no_speaker_labels_flagged():
    assert validate_call_transcript("some random audio noise blah blah") is not None


def test_no_agent_flagged():
    transcript = "Customer: Hello?\nCustomer: Is anyone there?\nCustomer: Hello?"
    assert validate_call_transcript(transcript) is not None


def test_no_customer_flagged():
    transcript = "Agent: Hi.\nAgent: How can I help?\nAgent: Hello?"
    assert validate_call_transcript(transcript) is not None


def test_too_short_flagged():
    assert validate_call_transcript("Agent: Hi.\nCustomer: Hi.") is not None


def test_speaker_dominance_flagged():
    transcript = "\n".join(["Agent: blah blah blah."] * 19 + ["Customer: ok."])
    assert validate_call_transcript(transcript) is not None


def test_empty_transcript_flagged():
    assert validate_call_transcript("") is not None
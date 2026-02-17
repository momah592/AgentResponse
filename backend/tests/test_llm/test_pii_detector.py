from backend.app.services.evaluation.guardrails.pii_detector import redact_file

transcript = redact_file(
    "big_test_transcript.txt", 
    output_path="transcript.txt",
    use_llm=False
)

print(transcript)

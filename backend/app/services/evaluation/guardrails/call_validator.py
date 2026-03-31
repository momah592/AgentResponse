#app/services/evaluation/guardrails/call_validator.py
"""
Call Transcript Validator
Checks whether a transcript appears to be a genuine call centre interaction
before running full evaluation. Returns a warning string if suspicious,
or None if the transcript looks valid.
Checks:


        
      Contains at least one "Agent:" line

        
      Contains at least one "Customer:" line

        
      Contains at least MIN_TURNS total speaker turns

        
      Agent and Customer turns are roughly interleaved (not one speaker dominating 90%+)

This is a heuristic check only — it does not use an LLM.
"""
from typing import Optional
MIN_TURNS = 4  # Minimum total speaker turns to consider it a real call
MAX_SINGLE_SPEAKER_RATIO = 0.90  # If one speaker > 90% of lines, flag it
def validate_call_transcript(transcript: str) -> Optional[str]:
    """
Validate that a transcript looks like a call centre interaction.

Returns:
    None if the transcript appears valid.
    A warning string if something looks wrong.
"""
    if not transcript or not transcript.strip():
        return "The audio could not be transcribed. The file may be silent, corrupted, or too short."

    lines = [l.strip() for l in transcript.splitlines() if l.strip()]
    agent_lines = [l for l in lines if l.startswith("Agent:")]
    customer_lines = [l for l in lines if l.startswith("Customer:")]
    total_turns = len(agent_lines) + len(customer_lines)

    if len(agent_lines) == 0 and len(customer_lines) == 0:
        return (
            "This audio does not appear to contain a call centre interaction. "
            "No agent or customer speech was detected. Please upload a recording "
            "of an agent speaking with a customer."
        )

    if len(agent_lines) == 0:
        return (
            "No agent speech was detected in this recording. "
            "Evaluation results may be unreliable."
        )

    if len(customer_lines) == 0:
        return (
            "No customer speech was detected in this recording. "
            "Evaluation results may be unreliable."
        )

    if total_turns < MIN_TURNS:
        return (
            f"This recording appears very short ({total_turns} speaker turns detected). "
            "Evaluation results may be unreliable for very brief interactions."
        )

    # Check for single-speaker dominance
    if total_turns > 0:
        agent_ratio = len(agent_lines) / total_turns
        if agent_ratio > MAX_SINGLE_SPEAKER_RATIO:
            return (
                "This recording appears to be mostly one speaker. "
                "It may not be a standard call centre interaction."
            )
        if agent_ratio < (1 - MAX_SINGLE_SPEAKER_RATIO):
            return (
                "This recording appears to be mostly one speaker. "
                "It may not be a standard call centre interaction."
            )

    return None  # All checks passed
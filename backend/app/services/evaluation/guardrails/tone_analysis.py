# backend/app/services/evaluation/guardrails/tone_analysis.py

"""
Tone Analysis Guardrail - STUB

Evaluate if the agent maintained a professional, polite, and empathetic tone.

TODO for implementer:
1. Write SYSTEM_PROMPT - explain what makes tone professional vs unprofessional
2. Write USER_PROMPT_TEMPLATE - ask LLM to analyze the conversation
3. Add at least 5 TEST_CASES
4. Test with real conversations

Assignee: [Your Name Here]
"""

SYSTEM_PROMPT = """
TODO: Write detailed instructions for the LLM here.

Should include:
- What is professional tone?
- What is unprofessional tone?
- Scoring criteria (0-10)
- JSON response format
"""

USER_PROMPT_TEMPLATE = """
TODO: Write the user prompt here.

Should include:
- {conversation} placeholder
- Clear instructions
"""


def generate_tone_prompt(conversation: str) -> list:
    """
    Generate tone analysis prompt.
    
    Args:
        conversation: Full conversation text
        
    Returns:
        List of message dicts for LLM API
    """
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": USER_PROMPT_TEMPLATE.format(conversation=conversation)}
    ]


TEST_CASES = [
    # TODO: Add at least 5 test cases
    # Example structure:
    # {
    #     "name": "Test name",
    #     "conversation": "Customer: ...\nAgent: ...",
    #     "expected_outcome": {
    #         "should_pass": True/False,
    #         "expected_score_range": (min, max),
    #         "reason": "Why this should pass/fail"
    #     }
    # }
]
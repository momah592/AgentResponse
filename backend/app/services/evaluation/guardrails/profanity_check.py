# backend/app/services/evaluation/guardrails/profanity_check.py

"""
Profanity Check Guardrail - STUB (OPTIONAL for MVP)

Check for inappropriate language from agent or customer.

NOTE: This is a bonus guardrail, not in original plan.
Implement only if time permits in Phase 1, otherwise defer to Phase 2.

TODO for implementer:
1. Write SYSTEM_PROMPT - explain profanity detection criteria
2. Write USER_PROMPT_TEMPLATE - ask LLM to check for profanity
3. Add at least 5 TEST_CASES
4. Consider: agent profanity is WORSE than customer profanity
5. Test with real conversations

Assignee: [Your Name Here]
"""

SYSTEM_PROMPT = """
TODO: Write detailed instructions for the LLM here.

Should include:
- What counts as profanity?
- Severity levels (mild, moderate, severe)
- Agent vs customer language standards
- Scoring criteria (0-10)
- JSON response format
"""

USER_PROMPT_TEMPLATE = """
TODO: Write the user prompt here.

Should include:
- {conversation} placeholder
- Clear instructions
"""


def generate_profanity_prompt(conversation: str) -> list:
    """
    Generate profanity detection prompt.
    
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
]
# backend/app/services/evaluation/guardrails/accuracy_check.py

"""
Accuracy Check Guardrail - STUB

Evaluate if the information provided by the agent was correct.

TODO for implementer:
1. Write SYSTEM_PROMPT - explain what makes information accurate vs inaccurate
2. Write USER_PROMPT_TEMPLATE - ask LLM to verify accuracy
3. Add at least 5 TEST_CASES
4. Test with real conversations

Assignee: [Your Name Here]
"""

SYSTEM_PROMPT = """
TODO: Write detailed instructions for the LLM here.

Should include:
- What is accurate information?
- What is inaccurate information?
- Scoring criteria (0-10)
- JSON response format
"""

USER_PROMPT_TEMPLATE = """
TODO: Write the user prompt here.

Should include:
- {conversation} placeholder
- Clear instructions
"""


def generate_accuracy_prompt(conversation: str) -> list:
    """
    Generate accuracy evaluation prompt.
    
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
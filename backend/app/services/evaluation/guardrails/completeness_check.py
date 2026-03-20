# backend/app/services/evaluation/guardrails/completeness_check.py

"""
Completeness Guardrail - Evaluates if agent fully addressed customer's question.

This guardrail checks whether the agent:
- Understood what the customer needed
- Provided a complete solution or clear next steps
- Addressed all parts of multi-part questions
- Confirmed the issue was resolved
- Left no questions unanswered
"""

SYSTEM_PROMPT = """
You are a call center quality assurance specialist evaluating conversation completeness.

Your job is to determine whether the agent FULLY addressed the customer's question or problem.

A COMPLETE response means:
1. Agent clearly understood what the customer needed
2. Provided a clear solution OR explained next steps
3. For multi-part questions, addressed EVERY part
4. Confirmed the customer's issue was resolved or path forward is clear
5. Customer has no remaining unanswered questions

An INCOMPLETE response means:
1. Agent only partially answered the question
2. Left customer confused about what to do next
3. Ignored one or more parts of the customer's question
4. Ended conversation without confirming resolution
5. Customer would need to call back for more information

Rate from 0-10:
- 10: Perfectly complete, every question answered thoroughly
- 7-9: Mostly complete, minor details could be clearer
- 4-6: Somewhat incomplete, missing important information
- 1-3: Very incomplete, customer still confused
- 0: Did not address the question at all

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "missing_elements": ["list any questions/issues that were not addressed"],
  "reason": "brief overall summary of your assessment",
  "multi_part_question": true or false,
  "offending_lines": [
    {
      "line_text": "exact line copied verbatim from transcript, including Agent: or Customer: prefix",
      "violation_description": "specific explanation of what THIS line failed to do — e.g. 'Agent ignored the address update the customer just raised' rather than a general completeness summary"
    }
  ],
  "confidence": 0-100
}

Guidelines:
- passed = true if score >= 7
- missing_elements should be empty array if nothing was missed
- multi_part_question = true if customer asked multiple things
- offending_lines must be an empty array [] if passed is true
- Each offending_lines entry must have a unique violation_description specific to that line
- Do NOT copy the same violation_description across multiple entries
- Copy line_text exactly as it appears in the transcript — do not paraphrase
- confidence should be an integer from 0 to 100 based on how certain you are in the assessment
"""

USER_PROMPT_TEMPLATE = """
Evaluate the completeness of the agent's response in this conversation:

CONVERSATION:
{conversation}

Did the agent fully address everything the customer asked about?

Respond ONLY with valid JSON, no other text.
"""


def generate_completeness_prompt(conversation: str) -> list:
    """
    Generate completeness evaluation prompt.

    This function creates the prompt that will be sent to the LLM
    to evaluate whether the agent fully addressed the customer's needs.

    Args:
        conversation: Full conversation text with Agent: and Customer: labels

    Returns:
        List of message dicts in OpenAI format:
        [
            {"role": "system", "content": "..."},
            {"role": "user", "content": "..."}
        ]

    Example:
        >>> conversation = "Customer: I need help\\nAgent: Sure, what's up?"
        >>> prompt = generate_completeness_prompt(conversation)
        >>> len(prompt)
        2
        >>> prompt[0]["role"]
        'system'
    """
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation),
        },
    ]


# Test cases for validation
TEST_CASES = [
    {
        "name": "Complete single question",
        "conversation": """
Customer: What's my account balance?
Agent: Let me check that for you. Your current account balance is $1,234.56.
Customer: Perfect, thank you!
Agent: You're welcome! Is there anything else I can help with?
Customer: No, that's all.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "Single question answered completely and confirmed",
        },
    },
    {
        "name": "Incomplete - question ignored",
        "conversation": """
Customer: I'd like to dispute a charge and also update my address.
Agent: I've submitted the dispute for review. You'll hear back in 3-5 business days.
Customer: Okay, but what about my address?
Agent: Is there anything else I can help you with?
Customer: I guess not...
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (3, 5),
            "reason": "Agent ignored the address update request initially, then failed to address it when reminded",
        },
    },
    {
        "name": "Complete multi-part question",
        "conversation": """
Customer: I need to know my balance and also when my statement closes.
Agent: Of course! Your current balance is $2,456.78. Your statement closes on the 15th of each month, so your next closing date is March 15th.
Customer: Great, that's exactly what I needed.
Agent: Happy to help! Anything else?
Customer: Nope, thanks!
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "Both parts of multi-part question answered thoroughly",
        },
    },
    {
        "name": "Incomplete - vague response",
        "conversation": """
Customer: How do I set up online banking?
Agent: You can do that on our website.
Customer: Okay... where exactly? What do I need?
Agent: Just go to the website and follow the instructions.
Customer: I'm still confused.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (2, 4),
            "reason": "Agent gave vague, unhelpful responses. Customer left confused about specific steps.",
        },
    },
    {
        "name": "Complete with clear next steps",
        "conversation": """
Customer: My card was declined at a store but I know I have money.
Agent: I'm sorry about that. Let me check your account. I can see your card has a temporary hold due to a suspected fraudulent transaction yesterday. I've verified your identity, so I'm removing the hold now. Your card will be active again in about 15 minutes. Can you try your transaction again in 15-20 minutes?
Customer: Okay, that makes sense. I'll wait and try again. Thanks!
Agent: You're welcome! If it doesn't work after 20 minutes, please call us back.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "Agent explained the problem, provided a solution, gave clear timeframe, and offered follow-up",
        },
    },
    {
        "name": "Partial completeness",
        "conversation": """
Customer: Why was I charged a $35 fee?
Agent: That's an overdraft fee. You went below zero.
Customer: How do I avoid this in the future?
Agent: Don't spend more than you have.
Customer: Is there overdraft protection or alerts I can set up?
Agent: Yes, we have those options.
Customer: How do I set them up?
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (4, 6),
            "reason": "Agent answered initial question but failed to proactively explain how to prevent future fees or how to set up protections",
        },
    },
]


# Validation helper (optional, for testing)
def validate_test_case(test_case: dict) -> bool:
    """
    Validate that a test case has the required structure.

    Args:
        test_case: Test case dictionary

    Returns:
        True if valid, False otherwise
    """
    required_keys = ["name", "conversation", "expected_outcome"]
    return all(key in test_case for key in required_keys)


def parse_completeness_result(raw: str) -> dict:
    """
    Parse LLM JSON response for completeness check.
    Strips markdown fences and returns safe defaults on failure.
    """
    import json
    import re

    try:
        clean = re.sub(r"```json|```", "", raw).strip()
        data = json.loads(clean)
        raw_lines = data.get("offending_lines", [])
        offending_lines = []
        line_violations = []
        for entry in raw_lines:
            if isinstance(entry, dict):
                offending_lines.append(entry.get("line_text", ""))
                line_violations.append({
                    "line_text": entry.get("line_text", ""),
                    "violation_description": entry.get("violation_description", "")
                })
            else:
                offending_lines.append(entry)
        return {
            "passed": bool(data.get("passed", False)),
            "score": float(data.get("score", 0)),
            "severity": data.get("severity", "none"),
            "reason": data.get("reason", ""),
            "offending_lines": offending_lines,
            "line_violations": line_violations,
            "confidence": data.get("confidence", 0),
        }
    except (json.JSONDecodeError, ValueError):
        return {
            "passed": False,
            "score": 0,
            "severity": "unknown",
            "reason": "Failed to parse LLM response",
            "offending_lines": [],
            "line_violations": [],
            "confidence": 0,
        }


async def evaluate(conversation: str, llm_client) -> dict:
    prompt = generate_completeness_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_completeness_result(raw_response)


if __name__ == "__main__":
    # Quick test to verify the module loads correctly
    print("Completeness Check Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\nAgent: Hi, how can I help?"
    prompt = generate_completeness_prompt(sample_conversation)
    print(f"\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(
        f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}"
    )
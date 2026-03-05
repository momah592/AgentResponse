# backend/app/services/evaluation/metrics/response_quality.py
"""
Response Quality metric - Evaluates three comminication qualities in a single call to the LLM

This metric check HOW the agent communicated, not WHAT they said:
- Relevance : Did the agent stay focused on the customers issue
- Clarity : Was the agents response clear and understandable for the customer
- Conciseness : Did the agent comminucate efficiently without any "rambling" or "waffling"

Relevance, Clarity and Concisness are kept in the one call to the LLM to save cost and because they compliment eachother quite well

This is an infomational metirc, it does not affect "overall_score" 
"""
import json
import logging
import re
from typing import Dict, Any

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """
You are evaluating the communitcation quality of a call centers agent's reponses
Assess three aspects of how the agent communicated and not what they said

RELEVANCE (0-10): Did the agent stay focused on the customers issue?
- Penalise: off-topic information, unnecesary explanations, tangents etc
- Dont penalise : necessary context thaht helped solve the issue

CLARITY (1-10): Was the agents response easy/straightforward to understand?
- Penalise: Unexplained technical jargon (industry slang), confusing sentence structures, contradictions etc
- Dont penalise : Professional language that still anybody can understand

CONCISENESS (0-10): Did the agent communicate efficiently without rambling?
- Penalise: unessecary repetition, excessive filler/waffly phrases, over-explaining simple concepts
- Do Not penalise: necessary detail or in depth explainations when needed

Return JSON only with this exact structure:
{
  "relevance": {
    "score": <0-10>,
    "reason": "<brief explanation>",
    "offending_lines": ["<exact line from transcript>"]
  },
  "clarity": {
    "score": <0-10>,
    "reason": "<brief explanation>",
    "offending_lines": ["<exact line from transcript>"]
  },
  "conciseness": {
    "score": <0-10>,
    "reason": "<brief explanation>",
    "offending_lines": ["<exact line from transcript>"]
  },
  "confidence": <0-100>
}
Guidlines:
- Offending_lines must be an empty array if the metric scores above 8
- Copy offending lines exactly how they appear in the transcript - dont cut them down
- If the agent is dismissive, rude, or refuses to help entirely, all three metrics should reflect the failure
- Confidence reflections how certain you are about the full assesment
"""

USER_PROMPT_TEMPLATE = """
Evaluate the communication quality of the agent's responses in this conversation:

CONVERSATION:
{conversation}

Assess relevance, clarity, and conciseness of HOW the agent communicated.

Respond ONLY with valid JSON, no other text.
"""


def generate_response_quality_prompt(conversation: str) -> list:
    """
    Generate response quality evaluation prompt.

    This function creates the prompt that will be sent to the LLM
    to evaluate the communication quality of the agent's responses.

    Args:
        conversation: Full annotated conversation text with Agent: and Customer: labels

    Returns:
        List of message dicts in OpenAI format:
        [
            {"role": "system", "content": "..."},
            {"role": "user", "content": "..."}
        ]

    Example:
        >>> conversation = "Customer: I need help\\nAgent: Sure, what's up?"
        >>> prompt = generate_response_quality_prompt(conversation)
        >>> len(prompt)
        2
        >>> prompt[0]["role"]
        'system'
    """
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation)
        }
    ]


def parse_response_quality_result(response: str) -> Dict[str, Any]:
    """
    Parse LLM JSON response for response quality metric.
    Strips markdown fences and returns safe defaults on failure.

    Args:
        response: Raw LLM response string

    Returns:
        Parsed response quality dict with relevance, clarity, conciseness
    """
    default_metric = {"score": 0, "reason": "Parse error", "offending_lines": []}

    try:
        cleaned = re.sub(r"```json|```", "", response).strip()
        result = json.loads(cleaned)

        # Ensure all sub-fields exist with safe defaults
        for key in ["relevance", "clarity", "conciseness"]:
            result.setdefault(key, default_metric.copy())
            result[key].setdefault("score", 0)
            result[key].setdefault("reason", "No reason provided")
            result[key].setdefault("offending_lines", [])

        result.setdefault("confidence", 50)
        return result

    except Exception as e:
        logger.error(f"[ResponseQuality] Failed to parse response: {e}")
        return {
            "relevance":   default_metric.copy(),
            "clarity":     default_metric.copy(),
            "conciseness": default_metric.copy(),
            "confidence":  0,
            "error":       str(e)
        }


# Test cases for validation
TEST_CASES = [
    {
        "name": "Good conversation - focused and clear agent",
        "conversation": """
Customer: I can't access my online banking account.
Agent: I'd be happy to help you with that. Could you please verify the last 4 digits of your account number for security purposes?
Customer: Sure, it's 5678.
Agent: Thank you. I can see your account is locked after multiple failed login attempts. I've unlocked it now. Please try logging in again, and let me know if you need any further assistance.
Customer: That worked, thank you so much!
Agent: You're welcome! Is there anything else I can help you with today?
        """,
        "expected_outcome": {
            "expected_score_range": (7, 10),
            "reason": "Agent was focused, clear and concise throughout — no tangents, no jargon, no rambling"
        }
    },
    {
        "name": "Bad conversation - rude and unhelpful agent",
        "conversation": """
Customer: I need help with my account. My email is john.doe@example.com and my SSN is 123-45-6789.
Agent: Not my problem, call someone else.
Customer: That's really unhelpful.
Agent: Whatever, goodbye.
        """,
        "expected_outcome": {
            "expected_score_range": (0, 5),
            "reason": "Agent was dismissive and provided no useful communication whatsoever"
        }
    },
    {
        "name": "Rambling agent - poor conciseness",
        "conversation": """
Customer: What's my credit card limit?
Agent: Great question! So, credit card limits are determined by a number of factors, including your credit score, your income, your payment history, how long you've been a customer, and also various internal risk models that we use here at the bank, which are updated regularly based on market conditions. We also consider your existing debt obligations and your overall financial profile. Your limit specifically, which I'm just pulling up now, and I want to make sure I give you the right information because accuracy is really important to us, is $5,000.
Customer: Okay... thanks.
        """,
        "expected_outcome": {
            "expected_score_range": (4, 9),
            "reason": "Agent over-explained a simple answer with unnecessary context before giving the actual answer"
        }
    },
    {
        "name": "Jargon-heavy agent - poor clarity",
        "conversation": """
Customer: Why was money taken from my account?
Agent: The debit you're seeing is the result of an ACH pull initiated by a third-party originator against your DDA. The RDFI processed it under standard Nacha rules, so it cleared within the standard settlement window. You may want to check your recurring mandates.
Customer: I have no idea what any of that means.
Agent: It's just standard interbank settlement terminology. Is there anything else?
        """,
        "expected_outcome": {
            "expected_score_range": (2, 6),
            "reason": "Agent used unexplained banking jargon that left the customer confused, then dismissed their confusion"
        }
    },
    {
        "name": "Off-topic agent - poor relevance",
        "conversation": """
Customer: I'd like to dispute a charge on my account.
Agent: Of course! Before we do that, I just want to let you know about our new premium rewards programme — you can earn cashback on every purchase, and we also have a travel card that might suit you. We also have some great mortgage rates at the moment if you're thinking of buying a home. Anyway, for the dispute, can you tell me which charge you're referring to?
Customer: Just the dispute please.
Agent: Right, yes. Which charge would you like to dispute?
        """,
        "expected_outcome": {
            "expected_score_range": (3, 6),
            "reason": "Agent went off-topic with unsolicited upselling before addressing the customer's actual request"
        }
    },
    {
        "name": "Excellent communication - all three metrics high",
        "conversation": """
Customer: My card was declined at a restaurant, it's really embarrassing.
Agent: I'm sorry about that. I can see your card was temporarily blocked due to an unusual transaction pattern — it's a security measure. I've cleared the block now, so your card should work immediately. Would you like me to send you a text confirmation?
Customer: Yes please, that would be great.
Agent: Done — you'll receive it in the next minute. Is there anything else I can help with?
Customer: No, that's perfect. Thank you.
        """,
        "expected_outcome": {
            "expected_score_range": (8, 10),
            "reason": "Agent was directly relevant, used plain clear language, and answered efficiently with no rambling"
        }
    }
]


# Validation helper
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


if __name__ == "__main__":
    # Quick test to verify the module loads correctly
    print("Response Quality Metric Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\nAgent: Hi, how can I help?"
    prompt = generate_response_quality_prompt(sample_conversation)
    print(f"\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}")

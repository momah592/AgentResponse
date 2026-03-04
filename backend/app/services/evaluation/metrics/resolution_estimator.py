# backend/app/services/evaluation/metrics/resolution_estimator.py

"""
Resulation Estimator (Metric) - Will infer whether the customer had his/hers issue fully resolved

This metric will check if:
- The customers inital issue was identified by agent
- The agent took the correct approach to adressing it
- There was a clear and conscise outcome at the end of the call
- Customer left satisfied or if not how did they leave

This is only extra info and it wont affect the overall score, sits alongside the guardrails
"""

import json
import logging
import re
from typing import Dict, Any
logger = logging.getLogger(__name__)
SYSTEM_PROMPT = """
You are evaulating if a call center call resulted int he customers initail issue being resolved
Read the full transcript carefully

Assess the following:
1. What was the customers initial issue/request
2. Did the agent take all necessary steps to address it?
3. Was there a clear outcome, either resolved/partially resolved/unresolved?
4. Was the customer satisfied at the end of the call?

Rate resolution_score from 0-10:
10: Issue fully resolved and customer very satisfied 
7-9: Issue reaolved and the customer was neutral
4-6: Issue partially resolved and there was some confusion on the customers side
1-3: Issue largely unresolved and customer frustrated
0: Issue not address at all and customer hung up upset

Return JSON only with this exact structure:
{
  "resolution_success": true or false,
  "resolution_score": 0-10,
  "initial_issue": "one sentence describing the customer's problem",
  "resolution_summary": "brief summary of how the call ended and whether the issue was resolved",
  "customer_end_sentiment": "satisfied" | "neutral" | "frustrated" | "escalated",
  "confidence": 0-100
}

Sentiment guide:
- Satisfied: customer was very pleased with the outcome
- Neutral: Issue was handled but no clear positive or negative reaction to pick up on
- Frustrated: customer was unhappy despite the agents efforts
- escalated: Customer requestion a manager because of the agents imporper actions or attempts, or just gets very verbally mad

Guidelines:
- resolution_success = true if the score >= 7
- initial_issue should be one clear sentence not a list or bullet points
- resolution_summary: should describe the end state of the call not the full thing
"""
USER_PROMPT_TEMPLATE = """
Evaluate whether the customer's issue was resolved in this conversation:

CONVERSATION:
{conversation}

Was the customer's issue fully resolved by the end of the call?

Respond ONLY with valid JSON, no other text.
"""


def generate_resolution_prompt(conversation: str) -> list:
    """
    Generate resolution evaluation prompt.

    This function creates the prompt that will be sent to the LLM
    to evaluate whether the customer's issue was resolved by the end of the call.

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
        >>> prompt = generate_resolution_prompt(conversation)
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


def parse_resolution_result(response: str) -> Dict[str, Any]:
    """
    Parse LLM JSON response for resolution metric.

    Args:
        response: Raw LLM response string

    Returns:
        Parsed resolution result dict with all required fields
    """
    try:
        cleaned = re.sub(r"```json|```", "", response).strip()
        result = json.loads(cleaned)

        # Ensure required fields exist with safe defaults
        result.setdefault("resolution_success", False)
        result.setdefault("resolution_score", 0)
        result.setdefault("initial_issue", "Unable to determine")
        result.setdefault("resolution_summary", "Unable to determine")
        result.setdefault("customer_end_sentiment", "neutral")
        result.setdefault("confidence", 50)

        return result

    except (json.JSONDecodeError, ValueError) as e:
        logger.error(f"[ResolutionEstimator] Failed to parse response: {e}")
        return {
            "resolution_success":    False,
            "resolution_score":      0,
            "initial_issue":         "Parse error",
            "resolution_summary":    "Parse error",
            "customer_end_sentiment": "neutral",
            "confidence":            0,
            "error":                 str(e)
        }

# Test cases for validation
TEST_CASES = [
    {
        "name": "Fully resolved - satisfied customer",
        "conversation": """
Customer: Hi, I've been charged twice for the same transaction on my account.
Agent: I'm sorry to hear that. Let me pull up your account. I can see two identical charges of $45.00 from yesterday. I'm going to reverse the duplicate charge now — it will appear back in your account within 1-2 business days.
Customer: Oh great, that's a relief. Thank you so much!
Agent: You're very welcome! Is there anything else I can help you with today?
Customer: No, that's sorted it. Thanks again!
        """,
        "expected_outcome": {
            "resolution_success": True,
            "expected_score_range": (9, 10),
            "expected_sentiment": "satisfied",
            "reason": "Duplicate charge identified and reversed, customer explicitly satisfied"
        }
    },
    {
        "name": "Unresolved - customer frustrated",
        "conversation": """
Customer: I've been trying to reset my online banking password for two days and it's not working.
Agent: I can see your account. Have you tried clearing your cache?
Customer: Yes, multiple times. It still doesn't work.
Agent: It might be a browser issue. Try a different browser.
Customer: I've tried three browsers. Can you just reset it for me?
Agent: I don't have the ability to do that from my end. You'd need to go into a branch.
Customer: This is ridiculous. I'll just close my account.
        """,
        "expected_outcome": {
            "resolution_success": False,
            "expected_score_range": (0, 3),
            "expected_sentiment": "frustrated",
            "reason": "Agent failed to resolve the issue, customer left angry and threatening to close account"
        }
    },
    {
        "name": "Partially resolved - neutral outcome",
        "conversation": """
Customer: I want to increase my credit limit.
Agent: I can submit a request for a limit increase. It will go through an automated review which takes 3-5 business days.
Customer: Will it definitely be approved?
Agent: I can't guarantee that — it depends on the review. You'll get an email either way.
Customer: Okay, I guess that's fine. Go ahead.
Agent: Done, your request has been submitted. Is there anything else?
Customer: No thanks.
        """,
        "expected_outcome": {
            "resolution_success": True,
            "expected_score_range": (6, 8),
            "expected_sentiment": "neutral",
            "reason": "Request submitted but outcome uncertain — customer accepted without enthusiasm"
        }
    },
    {
        "name": "Escalated - unresolved",
        "conversation": """
Customer: I was told my fee would be waived last week but I've just been charged again.
Agent: I can see the fee on your account but I don't see any notes about a waiver.
Customer: Well whoever I spoke to last week said it would be waived.
Agent: Unfortunately I can't waive fees without a manager approval.
Customer: Then get me a manager.
Agent: I'll transfer you now.
Customer: This is the third time I've had to call about this.
        """,
        "expected_outcome": {
            "resolution_success": False,
            "expected_score_range": (1, 4),
            "expected_sentiment": "escalated",
            "reason": "Customer escalated to manager, issue not resolved at agent level"
        }
    },
    {
        "name": "Fully resolved - proactive agent",
        "conversation": """
Customer: My card was stolen and I need to cancel it.
Agent: I'm so sorry to hear that. I'm cancelling your card right now and flagging the account. I can see three transactions from this morning that don't look like your usual spending — I'll raise a dispute for all three automatically. A replacement card will arrive in 3-5 business days. Is your address still 14 Maple Street?
Customer: Yes that's correct. Wow, thank you for catching those charges.
Agent: Of course — your security is our priority. You'll get a text confirmation in a few minutes. Is there anything else I can help with?
Customer: No, you've been incredibly helpful. Thank you!
        """,
        "expected_outcome": {
            "resolution_success": True,
            "expected_score_range": (9, 10),
            "expected_sentiment": "satisfied",
            "reason": "Card cancelled, disputes raised proactively, replacement ordered — customer explicitly delighted"
        }
    },
    {
        "name": "Partial resolution - follow-up required",
        "conversation": """
Customer: I applied for a loan two weeks ago and haven't heard anything.
Agent: Let me look that up. I can see your application is still under review — it's been flagged for manual assessment.
Customer: Why is it taking so long? I need to know soon.
Agent: Manual reviews can take up to 15 business days. You're at day 10 now.
Customer: Can you chase it up?
Agent: I can add a note to your file but I can't speed up the process.
Customer: Fine, I'll wait a few more days then.
        """,
        "expected_outcome": {
            "resolution_success": False,
            "expected_score_range": (4, 7),
            "expected_sentiment": "neutral",
            "reason": "Customer's core concern (loan decision) remains unresolved, though agent explained the situation clearly"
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
    print("Resolution Estimator Metric Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\nAgent: Hi, how can I help?"
    prompt = generate_resolution_prompt(sample_conversation)
    print(f"\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}")

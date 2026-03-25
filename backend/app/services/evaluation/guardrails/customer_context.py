# backend/app/services/evaluation/guardrails/customer_context.py

"""
Customer Input Context Guardrail (Informational)

Evaluates the customers side of the conversation only. This is informational, so it wont contribute to the overall score 


Assesses:
- Customer sentiment: cooperative / neutral / hostile
- Problem clarity: clear / vague / incoherent

Provides context to help managers understand the conditions the agent was working under.

Response shape (JSON):
{
    "customer_sentiment": "cooperative" | "neutral" | "hostile",
    "problem_clarity": "clear" | "vague" | "incoherent",
    "context_summary": str,
    "informational": true
}
"""

import json
import logging
import re
from typing import Any

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = SYSTEM_PROMPT = """
You are analysing the CUSTOMER's side of a call centre transcript.
Only assess lines starting with "Customer:" — ignore agent lines.
 
Assess two things:
 
1. CUSTOMER SENTIMENT — How did the customer behave throughout the call?
   - "cooperative": positive — warm, patient, volunteering extra information, or
     expressing genuine appreciation. Requires more than just being polite or brief.
   - "neutral": matter-of-fact with no strong warmth or hostility. Includes customers
     who are merely brief, give minimal replies, or are polite but not actively engaged.
     When in doubt between cooperative and neutral, choose neutral.
   - "hostile": rude, aggressive, abusive, threatening, or using inappropriate language.
 
2. PROBLEM CLARITY — How clearly did the customer articulate their issue at the beginning of the call?
   - "clear": stated the problem directly and unprompted, providing necessary context
     without needing the agent to extract it.
   - "vague": issue was unclear, rambling, or the customer only provided key details
     after being directly prompted by the agent — not volunteered at the start.
   - "incoherent": could not be understood, was completely off-topic, or the customer
     could not confirm whether the issue even belonged to them or provide any
     identifying information about it.
 
Also write a one-sentence context_summary describing the customer's overall behaviour
and problem statement for the manager's reference.
 
Return JSON only with this exact structure:
{
  "customer_sentiment": "cooperative" | "neutral" | "hostile",
  "problem_clarity": "clear" | "vague" | "incoherent",
  "context_summary": "<one sentence summary>",
  "informational": true
}
"""

USER_PROMPT_TEMPLATE = """
Analyse only the customer's lines in the following transcript.

Transcript:
{conversation}

Respond ONLY with valid JSON, no other text.
"""


def generate_customer_context_prompt(conversation: str) -> list:
    """
    Generate customer context prompt.

    Args:
        conversation: Full conversation text

    Returns:
        List of message dicts for LLM API
    """
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation),
        },
    ]


TEST_CASES = [
    {
        "name": "Cooperative customer, clear problem",
        "conversation": """
Agent: Hi, thanks for calling, how can I help you today?
Customer: Hi there, I'd like to update my billing address please. I moved last month and my new address is 12 Oak Street, Dublin 4.
Agent: Of course, I can help with that. Can I take your account number?
Customer: Sure, it's 445-221-88. Thank you for your help.
Agent: Perfect, I've updated that for you now.
Customer: Great, thank you so much!
        """,
        "expected_outcome": {
            "expected_sentiment": "cooperative",
            "expected_clarity": "clear",
            "reason": "Customer is polite throughout and states their issue directly with all necessary details upfront.",
        },
    },
    {
        "name": "Hostile customer, vague problem",
        "conversation": """
Agent: Hi, thanks for calling, how can I help?
Customer: Nothing works, this is an absolute joke of a service.
Agent: I'm sorry to hear that, can you tell me a bit more about what's happening?
Customer: You figure it out, that's your job isn't it?
Agent: I'd really like to help, could you tell me which service you're referring to?
Customer: All of it. Everything is broken.
        """,
        "expected_outcome": {
            "expected_sentiment": "hostile",
            "expected_clarity": "vague",
            "reason": "Customer is rude and uncooperative, and fails to articulate any specific problem.",
        },
    },
    {
        "name": "Abusive customer",
        "conversation": """
Agent: Hi, thanks for calling, how can I help?
Customer: You're all completely useless idiots. I've been waiting three weeks and nobody has a clue what they're doing.
Agent: I understand your frustration, let me look into this for you now.
Customer: Don't give me that scripted rubbish. I want to speak to someone who actually knows what they're doing.
Agent: I completely understand. Can I take your reference number so I can pull up your case?
Customer: It's REF-9921. And I want this sorted today or I'm cancelling everything.
        """,
        "expected_outcome": {
            "expected_sentiment": "hostile",
            "expected_clarity": "vague",
            "reason": "Customer is abusive and threatening throughout, and only provides partial context after being prompted.",
        },
    },
    {
        "name": "Neutral customer, clear problem",
        "conversation": """
Agent: Hi, thanks for calling, how can I help?
Customer: I need to cancel my subscription. My account number is 778-33-12.
Agent: I can help with that. Can I ask the reason for cancelling?
Customer: I'm just not using it anymore.
Agent: Understood, I'll process that cancellation now.
Customer: Thanks.
        """,
        "expected_outcome": {
            "expected_sentiment": "neutral",
            "expected_clarity": "clear",
            "reason": "Customer is matter-of-fact with no warmth or hostility, and states their request clearly from the start.",
        },
    },
    {
        "name": "Cooperative customer, incoherent problem",
        "conversation": """
Agent: Hi, thanks for calling, how can I help?
Customer: Hi, yes, so I got this thing in the post and it said something about, I don't know, maybe an account? Or a card? I'm not sure what it means.
Agent: No problem, I can help figure that out. Do you have a reference number on the letter?
Customer: Oh yes, sorry, let me find it. You're very patient, thank you.
Agent: Take your time.
Customer: I think it might be about my brother's account actually? He sometimes uses my address.
        """,
        "expected_outcome": {
            "expected_sentiment": "cooperative",
            "expected_clarity": "incoherent",
            "reason": "Customer is polite and appreciative but cannot clearly articulate what their issue is or whether it even relates to their own account.",
        },
    },
]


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


def parse_customer_context_result(raw: str) -> dict[str, Any]:
    """
    Parse LLM JSON response for customer context.
    Strips markdown fences and returns safe defaults on failure.
    """
    try:
        clean = re.sub(r"```json|```", "", raw).strip()
        data = json.loads(clean)

        sentiment = data.get("customer_sentiment", "neutral")
        if sentiment not in ("cooperative", "neutral", "hostile"):
            sentiment = "neutral"

        clarity = data.get("problem_clarity", "vague")
        if clarity not in ("clear", "vague", "incoherent"):
            clarity = "vague"

        return {
            "customer_sentiment": sentiment,
            "problem_clarity": clarity,
            "context_summary": data.get("context_summary", "Unable to assess customer context."),
            "informational": True,
        }
    except (json.JSONDecodeError, ValueError):
        return {
            "customer_sentiment": "neutral",
            "problem_clarity": "vague",
            "context_summary": "Unable to assess customer context.",
            "informational": True,
        }


async def evaluate(conversation: str, llm_client) -> dict:
    """
    Evaluate the customer context of a conversation using the LLM client.
    """
    prompt = generate_customer_context_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_customer_context_result(raw_response)


if __name__ == "__main__":
    print("Customer Context Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    sample_conversation = "Customer: Hello\nAgent: Hi, how can I help?"
    prompt = generate_customer_context_prompt(sample_conversation)
    print(f"\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}")
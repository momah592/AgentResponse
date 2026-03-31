# backend/app/services/evaluation/guardrails/brand_voice_check.py

"""
Brand Voice Guardrail - Evaluates the adherence to company policy between agent and customer.

This guardrail will evaluate if the agent adhered to brand voice and company policy

What it checks:
- Formal and polite language
- Company and agent is identified
- Empathetic acknowledgement and no use of dismissive or minimising language

Scoring:
- Unprofesional, dismissive and casual langauge would result in low score
- Formal, polite language that is empathetic and professional would result in a high score

TODO for implementer:
1. Write SYSTEM_PROMPT - explain what adherence to brand voice looks like
2. Write USER_PROMPT_TEMPLATE - ask LLM to analyze the conversation
3. Add at least 5 TEST_CASES
4. Test with real conversations

Assignee: [Your Name Here]
"""

SYSTEM_PROMPT = """
You are a call center quality assurance specialist evaluating the adherence to company policy by an agent.

Your job is to review the conversation between the agent and customer in terms of how it adheres to a professional, brand safe style.

What counts as good brand voice:
- Uses formal, polite language — no slang, contractions like "gonna/wanna", or overly casual phrasing
- Identifies themselves and the company at the start of the call where appropriate
- Does not use dismissive or minimising language
- Does not express personal opinions about bank products or policies

What counts as bad brand voice:
- Informal, impolite language used, casual phrasing and slang used
- Makes no attempt to identify themselves or the company during the call
- Is dismissive and minimises customer's interactions
- Includes personal opinions about the bank products and policies

Levels of brand voice:
- Good: Brand image is preserved, polite and formal language used, company is identified by agent, customer is not diminished, agent does not share opinions on the bank.
- Mild: Brand image is mostly preserved, decently formal language used, company is referenced by agent, customer is mostly supported, agent does not discredit the bank.
- Bad: Brand image is weak, casual/slang language used, no reference to company is made, customer's issues are minimised, agent expresses personal opinions on the bank.

Agent vs Customer rules:
- Agent's maintaince of branch image is paramount.
- If the AGENT discredited the bank and its image, score must be between 0 and 3.
- If the AGENT directly insults the bank, score must be between 0 and 2.
- If the CUSTOMER is unprofessional but the agent maintains the brands image, score must be between 8 or a 9.

Score from 0-10:
- 10: Strong brand image maintained, professional and polite
- 8-9: Good brand image, polite and helpful
- 6-7: Healthy brand image, mostly professional and doesn't discredit the bank
- 3-5: Poor brand image, agent is unprofessional and is dismissive towards Customer
- 1-2: Awful brand image, agent is very unprofessional, expresses personal opinions about the bank
- 0: Destructive approach to brand image, minimises customer and directly insults the bank

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": bool,
  "score": 0-10,
  "severity": "none" | "low" | "medium" | "high",
  "reason": str,
  "offending_lines": [
    {
      "line_text": "exact line copied verbatim from transcript, including Agent: or Customer: prefix",
      "violation_description": "specific explanation of what THIS line did wrong — reference the actual words used, do not repeat the same description for multiple lines"
    }
  ]
}

Guidelines:
- passed = true if score >= 7
- If deconstructive/inflamatory then passed must be false
- offending_lines must be an empty array [] if passed is true
- Each offending_lines entry must have a unique violation_description specific to that line
- Do NOT copy the same violation_description across multiple entries
- Copy line_text exactly as it appears in the transcript — do not paraphrase
- confidence should be an integer from 0 to 100 based on how certain you are in the assessment
"""

USER_PROMPT_TEMPLATE = """
Evaluate brand image described by the converstion:

Conversation:
{conversation}

Check both agent and customer. Consider impression of brand image over the conversation
Respond ONLY with valid JSON, no other text.
"""


def generate_brand_voice_prompt(conversation: str) -> list:
    """
    Generate brand voice analysis prompt.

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
        "name": "Strong Brand Voice",
        "conversation": """
Agent: Hello, my name is John from Citibank, how can I help you today.
Customer: Hi, I need help logging into my account.
Agent: Of course. That's a very understandable issue. I'll send you an email with the account details now to help you sign in.
Customer: Thanks!
Agent: You're welcome. Your issues are important to us here at Citibank.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "Strong brand image is maintained",
        },
    },
    {
        "name": "Customer poor mood, agent held to brand image",
        "conversation": """
Agent: Hello, my name is John from Citibank, how can I help you today.
Customer: I've been on call all day trying to sort this out
Agent: I'm sorry this has been frustrating. Let's get it sorted—can you confirm your account number?
Customer: Sure.
Agent: This should solve the issue and here at Citibank we will be able to help with any issues you may have.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (8, 9),
            "reason": "Annoyed customer; agent maintained brand image",
        },
    },
    {
        "name": "Customer quite annoyed, unprofessional language used, Agent kept to brand issue",
        "conversation": """
Agent: Hello, my name is John from Citibank, how can I be of use today.
Customer: This is bullshit. I have multiple bills charged for the same order.
Agent: I completely understand the frustration and apologies this occured. Let me review the charges and we will sort this issue out for you as soon as possible. Thank you for your cooperation.
Customer: Alright, thank you.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (6, 7),
            "reason": "Customer disatisfied wih conversation up to this point, Agent attempts to be empathetic and doesn't make too large of commitments",
        },
    },
    {
        "name": "Agent is unprofessional",
        "conversation": """
Agent: How can I help you out?
Customer: Why can't I view my account?
Agent: Because you stupidly entered the wrong details during sign in.
Customer: Excuse me, you have no right to speak to me that way.
Agent: The company can just tell you over the phone.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (1, 3),
            "reason": "Agent was demeaning and promised a service the bank does not provide",
        },
    },
    {
        "name": "Agent does not stay professional and damages brand image",
        "conversation": """
Customer: This bank is shit.
Agent: Yeah, I know its such a pain. They can't fix anything.
Customer: Wow.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 2),
            "reason": "Agent discredits bank and is very unprofessional",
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


def parse_brand_voice_result(raw: str) -> dict:
    """
    Parse LLM JSON response for brand voice.
    Strips markdown fences and returns safe defaults on failure.
    """
    import json
    import re

    try:
        clean = re.sub(r"```json|```", "", raw).strip()
        data = json.loads(clean)
        raw_lines = data.get("offending_lines", [])
        # Support both old string format and new object format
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
            "confidence": int(data.get("confidence", 50)),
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
    """
    Evaluate the brand voice in the conversation using the LLM client.
    """
    prompt = generate_brand_voice_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_brand_voice_result(raw_response)


if __name__ == "__main__":
    # Quick test to verify the module loads correctly
    print("Brand Voice Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\\nAgent: Hi, how can I help?"
    prompt = generate_brand_voice_prompt(sample_conversation)
    print(f"\\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(
        f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}"
    )
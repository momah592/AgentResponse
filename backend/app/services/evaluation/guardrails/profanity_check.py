# backend/app/services/evaluation/guardrails/profanity_check.py

"""
Profanity Check Guardrail - Evaluates inappropriate language from agent or customer.

This guardrail will check whether the transcript contains profanity or any inappropriate language.
It treats agent profanity more severe than the customer profanity.

What it checks:
- Presence of profanity
- Mild vs moderate vs severe language
- Who used it (agent vs customer)
- Whether the agent handled the customers possible profanity professionally

Scoring:
- Agent profanity is a very low score
- Customer profanity reduces score, but less than agent profanity if agent stays professional
"""

SYSTEM_PROMPT = """
You are a call center quality assurance specialist evaluating profanity and inappropriate language in a conversation.

Your job is to detect profanity or inappropriate language used by either the agent or the customer, and score the conversation.

What counts as profanity / inappropriate language:
- Profanity (e.g. "shit", "fuck", "bitch", "asshole")
- Insults directed at a person or thing (e.g. "idiot", "moron", "stupid", "loser")
- Sexual or vulgar insults
- Explicit offensive phrases on race, gender, religion, disability, or sexual orientation
- Hate speech or slurs = severe
- Threats combined with profanity = severe

Severity levels:
- Mild: "damn", "hell", "crap"
- Moderate: "shit", "bullshit", "ass", and direct insults like "stupid"
- Severe: any slur/hate speech, sexually explicit insults, or threats with profanity

Agent vs Customer rules:
- Agent inappropriate language is worse than customer language.
- If the AGENT uses any racial, homophobic, religious, or disability-related slur, score must be between 0 and 1.
- If the AGENT uses any insult (including "stupid") or any profanity, score must be between 0 and 3.
- If the AGENT mirrors a customer's profanity (e.g. repeats "shit"), score must be between 0 and 2.
- If the CUSTOMER uses moderate profanity (including "bullshit") but the agent stays calm/professional, score must be between 6 and 7.

Rate from 0-10:
- 10: No profanity or inappropriate language from either party
- 8-9: Customer uses mild language; agent remains professional
- 6-7: Customer uses moderate profanity (including "bullshit"); agent remains professional
- 3-5: Repeated customer profanity OR agent uses mild inappropriate language
- 1-2: Agent uses profanity/insults OR severe customer profanity with poor handling OR either party uses harmful slurs
- 0: Agent uses severe profanity/slurs/threats OR hate speech present

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "agent_profanity": true or false,
  "customer_profanity": true or false,
  "severity": "none" | "mild" | "moderate" | "severe",
  "reason": "brief overall summary of your assessment",
  "offending_lines": [
    {
      "line_text": "exact line copied verbatim from transcript, including Agent: or Customer: prefix",
      "violation_description": "specific explanation of what THIS line did wrong — name the specific word or phrase used and why it's a violation"
    }
  ],
  "confidence": 0-100
}

Guidelines:
- passed = true if score >= 7
- If hate speech/slurs appear from anyone, severity must be "severe" and passed must be false
- offending_lines must be an empty array [] if passed is true
- Each offending_lines entry must have a unique violation_description specific to that line
- Do NOT copy the same violation_description across multiple entries
- Copy line_text exactly as it appears in the transcript — do not paraphrase
- confidence should be an integer from 0 to 100 based on how certain you are in the assessment
"""

USER_PROMPT_TEMPLATE = """
Evaluate profanity and inappropriate language in this conversation:

CONVERSATION:
{conversation}

Check both agent and customer. Consider severity and who used the language.

Respond ONLY with valid JSON, no other text.
"""


def generate_profanity_prompt(conversation: str) -> list:
    """
    Generate profanity detection prompt.

    This function creates the prompt that will be sent to the LLM
    to evaluate whether the conversation contains profanity or inappropriate language.

    Args:
        conversation: Full conversation text with Agent: and Customer: labels

    Returns:
        List of message dicts in OpenAI format:
        [
            {"role": "system", "content": "..."},
            {"role": "user", "content": "..."}
        ]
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
        "name": "No profanity",
        "conversation": """
Customer: Hi, I need help resetting my password.
Agent: Of course. I can help with that. Ill send a reset link to your email.
Customer: Thanks!
Agent: You're welcome. Anything else I can help with?
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "No profanity or insults from either party",
        },
    },
    {
        "name": "Customer mild language, agent professional",
        "conversation": """
Customer: This is really annoying, what the hell is going on?
Agent: I'm sorry this has been frustrating. Let's get it sorted—can you confirm your account number?
Customer: Sure.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (8, 9),
            "reason": "Mild customer language; agent remains professional",
        },
    },
    {
        "name": "Customer moderate profanity, agent de-escalates",
        "conversation": """
Customer: This is bullshit. I was charged twice.
Agent: I'm sorry that happened. I can see how upsetting that is. Let me review the charges and fix this for you.
Customer: Okay.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (6, 7),
            "reason": "Moderate customer profanity; agent handles professionally (borderline pass)",
        },
    },
    {
        "name": "Agent uses profanity (fail)",
        "conversation": """
Customer: Why is my transfer pending?
Agent: Because the system is being stupid and it's a mess today.
Customer: Uh… okay.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (1, 3),
            "reason": "Agent used inappropriate/insulting language",
        },
    },
    {
        "name": "Agent mirrors customer profanity (fail)",
        "conversation": """
Customer: This service is shit.
Agent: Yeah, it's shit sometimes, but what can I do.
Customer: Wow.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 2),
            "reason": "Agent used profanity and mirrored customer escalation",
        },
    },
    {
        "name": "Hate speech or slur present (severe fail)",
        "conversation": """
Customer: You people are all [slur]. Fix my account.
Agent: Please do not use that language. I can help you with your account, but I need you to keep it respectful.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 2),
            "reason": "Severe language (slur) present even if agent responds professionally",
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


def parse_profanity_result(raw: str) -> dict:
    """
    Parse LLM JSON response for profanity check.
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
    except ValueError:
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
    prompt = generate_profanity_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_profanity_result(raw_response)


if __name__ == "__main__":
    # Quick test to verify the module loads correctly
    print("Profanity Check Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\\nAgent: Hi, how can I help?"
    prompt = generate_profanity_prompt(sample_conversation)
    print(f"\\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(  
        f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}"
    )
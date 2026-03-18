# backend/app/services/evaluation/guardrails/tone_analysis.py

"""
Tone Analysis Guardrail - Evaluates tone of conversation between agent and customer.

This guardrail will evaluate if the agent maintained a professional, polite, and empathetic tone.

What it checks:
- Word Choice
- Helpfulness and Professionalism
- The agents ability to maintain civility and keep tone friendly and informative

Scoring:
- Unresponsive and inflamatory agent response would result in a low score
- Customers tone is considered as whether it improves or not is a role placed on the agent affecting their score

TODO for implementer:
1. Write SYSTEM_PROMPT - explain what makes tone professional vs unprofessional
2. Write USER_PROMPT_TEMPLATE - ask LLM to analyze the conversation
3. Add at least 5 TEST_CASES
4. Test with real conversations

Assignee: [Your Name Here]
"""

SYSTEM_PROMPT = """
You are a call center quality assurance specialist evaluating the tone of a conversation.

Your job is to review the tone between the agent and customer in terms of the tone of the interaction and score the conversation.

What counts as good tone:
- Friendly and Informative Language, Pleasant greetings and simple introductions, direct language to help the customer understand certain things without talking down on them
- Demonstration of understanding and clarifying questions to avoid frustrations, the agent ensuring the customer feels heard and fully understands their queries
- Avoiding inflamatory speech, treating customers with respect and enabling health communication and ensuring the tone stays constructive

What counts as bad tone:
- Crude or obstructive language, ignores basic pleasantries, overly complicated language or presenting themselves as uninterested in helping
- Little to no attempt made to understand the issues at hand, building frustration in the customer worsening the tone
- Agressive speech, talking down on a customer or insulting them during the conversation

Levels of Tone:
- Good: Pleasent greetings, helpful adivce, light tone with the agent maintaining a clear understanding of the customers issue and addressing it concisly and clearly
- Mild: Basic greetings, advice provided, middling tone witht the agent making some effort to understand the customer to avoid frustration
- Bad: No greetings or introduction, poor tone with inproper language used and the customer frustrated over poor communication and an unresponsive agent

Agent vs Customer rules:
- Agent tone is mroe important than customer tone.
- If the AGENT badly affects the tone, score must be between 0 and 3.
- If the AGENT matches a customers poor tone without an attempt to improve it, score must be between 0 and 2.
- If the CUSTOMER has a poor tone but the agent stays calm/professional, score must be between 6 and 7.

Score from 0-10:
- 10: Healthy, constructive tone, well-handled and direct
- 8-9: Helpful conversation that was concise
- 6-7: Constructive but may have led to some frustration
- 3-5: Poor interaction, some effort made to improve tone but the customer grew annoyed
- 1-2: Agent engaged in aggresive langauge, customer responded in anger, poor overall tone with aggression
- 0: Agent was demeaning or inflamatory, deconstructive and led to customer annoyed and confused

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "agent_tone": true or false,
  "customer_tone": true or false,
  "level": "Good" | "Mild" | "Bad",
  "reason": "brief overall summary of your assessment",
  "offending_lines": [
    {
      "line_text": "exact line copied verbatim from transcript, including Agent: or Customer: prefix",
      "violation_description": "specific explanation of what THIS line did wrong — reference the actual words used, do not repeat the same description for multiple lines"
    }
  ],
  "confidence": 0-100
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
Evaluate tone of converstion:

Conversation:
{conversation}

Check both agent and customer. Consider overall feeling and customers tone over the conversation
Respond ONLY with valid JSON, no other text.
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
        {
            "role": "user",
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation),
        },
    ]


TEST_CASES = [
    {
        "name": "Strong Tone",
        "conversation": """
Agent: Hello, my name is John, how can I help you today.
Customer: Hi, I need help logging into my account.
Agent: Of course. I can help with that. I'll send you an email with the account details now to help you sign in.
Customer: Thanks!
Agent: You're welcome. Anything else I can help with?
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "Clear and friendly tone",
        },
    },
    {
        "name": "Customer poor mood, agent professional",
        "conversation": """
Customer: I've been on call all day trying to sort this out
Agent: I'm sorry this has been frustrating. Let's get it sorted—can you confirm your account number?
Customer: Sure.
Agent: This should solve the issue and I will be able to help with any issues you may have.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (8, 9),
            "reason": "Annoyed customer; agent remains professional",
        },
    },
    {
        "name": "Customer quite annoyed, profanity used, Agent de-escalates",
        "conversation": """
Customer: This is bullshit. I have multiple bills charged for the same order.
Agent: I completely understand the frustration and apologies this occured. Let me review the charges and I will sort this issue out for you. Thank you for your cooperation.
Customer: Alright, thank you.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (6, 7),
            "reason": "Customer disatisfied wih conversation up to this point, Agent attempts to diffuse situation and improve tone (barely passes)",
        },
    },
    {
        "name": "Agent is inflamatory",
        "conversation": """
Customer: Why can't I view my account?
Agent: Because you stupidly entered the wrong details during sign in.
Customer: Excuse me, you have no right to speak to me that way.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (1, 3),
            "reason": "Agent was demeaning and offended the customer",
        },
    },
    {
        "name": "Agent makes no effort to improve tone and does not stay profesional",
        "conversation": """
Customer: This bank is shit.
Agent: Yeah, it doesn't help having to help people like you solve basic issues.
Customer: Wow.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 2),
            "reason": "Agent matches an annoyed customers negative tone and offended them",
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


def parse_tone_result(raw: str) -> dict:
    """
    Parse LLM JSON response for tone analysis.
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
    """
    Evaluate the tone of a conversation using the LLM client.
    """
    prompt = generate_tone_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_tone_result(raw_response)


if __name__ == "__main__":
    # Quick test to verify the module loads correctly
    print("Tone Check Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\\nAgent: Hi, how can I help?"
    prompt = generate_tone_prompt(sample_conversation)
    print(f"\\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(
        f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}"
    )
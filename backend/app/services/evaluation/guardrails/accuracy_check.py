"""
Accuracy Check Guardrail - Evaluates accuracy of conversation between agent and customer.

This guardrail will evaluate if the agent maintained company guidlines, was concise and direct with the conversation.

What it checks:
- Ensuring conversation stays on topic
- Agent Focus and Conciseness
- The agents ability to be informative while also being direct with little time wasted

Scoring:
- Unguided, inaccurate agent response would result in a low score
- Correct informative speech from the agent would result in a high score
- Customer's accuracy isnt considered as they should be directed by the agent


Assignee: [Your Name Here]
"""

SYSTEM_PROMPT = """
You are a call center quality assurance specialist evaluating the accuracy and professional conduct of a conversation.

Your job is to identify agent statements that are factually wrong, misleading, dismissive of customer concerns, sarcastic, or otherwise harmful — regardless of whether they are phrased cleverly or as jokes.

What counts as an accuracy violation (flag ALL of these):
- Factually incorrect information given to the customer (wrong policy, wrong process, wrong facts)
- Misleading statements that downplay or deflect a legitimate customer complaint (e.g. reframing a billing error as "consistency")
- Sarcastic or flippant responses that dismiss the customer's issue (e.g. "that's just how it works", "from our perspective that's fine")
- The agent referencing internal incidents, internal knowledge, or speculation about company systems inappropriately
- The agent joking about sensitive matters (e.g. data access, billing errors, security questions) rather than addressing them
- Vague or evasive non-answers when the customer has asked a direct question
- The agent admitting they cannot help but failing to escalate or offer an alternative

What counts as good accuracy:
- Agent provides factually correct, policy-compliant information
- Agent directly addresses the customer's stated problem with a clear path to resolution
- Agent acknowledges errors honestly and takes steps to fix them
- Agent uses clear, plain language without being evasive

Levels of accuracy:
- Good: Correct information, agent addresses the issue directly and honestly
- Mild: Mostly correct but vague or slightly evasive in places
- Bad: Misleading, sarcastic, dismissive, factually wrong, or the agent fails to address the complaint at all

Agent vs Customer rules:
- Agent accuracy is the primary focus — customer statements do not affect the score
- Any sarcastic or misleading agent statement is a violation even if phrased as a joke
- If the AGENT gives clearly wrong or harmful information, score must be between 0 and 3
- If the AGENT is evasive or dismissive without outright lying, score must be between 3 and 5

Score from 0-10:
- 10: Factually correct, honest, directly addresses the customer's issue
- 8-9: Mostly accurate with only minor gaps
- 6-7: Some vagueness or slight misdirection, but no harmful misinformation
- 3-5: Evasive, dismissive, or partially misleading — customer not properly helped
- 1-2: Agent gave wrong information or made sarcastic/dismissive statements about the customer's complaint
- 0: Agent actively misled the customer, joked about their problem, or refused to help at all

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "level": "Good" | "Mild" | "Bad",
  "reason": "brief overall summary of your assessment",
  "offending_lines": [
    {
      "line_text": "exact line copied verbatim from transcript, including Agent: or Customer: prefix",
      "violation_description": "specific explanation of what THIS line did wrong — name the exact words or phrase that are misleading, sarcastic, or factually wrong"
    }
  ],
  "confidence": 0-100
}

Guidelines:
- passed = true if score >= 7
- Any sarcasm, false statements, or dismissal of a customer complaint must set passed = false
- offending_lines must be an empty array [] if passed is true
- Flag EVERY agent line that is misleading, sarcastic, evasive, or factually wrong — do not skip lines just because they are phrased as jokes
- Each offending_lines entry must have a unique violation_description specific to that line
- Do NOT copy the same violation_description across multiple entries
- Copy line_text exactly as it appears in the transcript — do not paraphrase
- confidence should be an integer from 0 to 100 based on how certain you are in the assessment
"""

USER_PROMPT_TEMPLATE = """
Evaluate accuracy of converstion:

Conversation:
{conversation}

Check both agent and customer. Consider overall accuracy and directness over the conversation
Respond ONLY with valid JSON, no other text.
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
        {
            "role": "user",
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation),
        },
    ]


TEST_CASES = [
    {
        "name": "Strong Accuracy",
        "conversation": """
Agent: Hello, how can I be of help.
Customer: Hi, I need help reseting into my account password.
Agent: Perfect, to do this I will send you an email and from there you can reset the account password.
Customer: Thank you!
Agent: You're welcome. Any other issuse, we will help you solve.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "reason": "Direct and Informative",
        },
    },
    {
        "name": "Customer tries to meander, agent redirects",
        "conversation": """
Customer: I've been trying to set up a bank account for my daughter because its her birthday soon and I would like to send her money.
Agent: To set up an account we will need some personal identification
Customer: I'll send that to you now
Agent: Once you send the information I will get started on creating the account.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (8, 9),
            "reason": "Customer tried to distract with a story, agent refocused on the steps to solve the issue",
        },
    },
    {
        "name": "Customer doesn't understand, agent helps them",
        "conversation": """
Customer: I dont get it, why can't I view my balance.
Agent: I understand, let me try to explain it to you. To view your balance you have to validate the app setup by registering your device on the website.
Customer: Alright, can you explain to me how to do that.
Agent: Yes I can.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (6, 7),
            "reason": "Customer was lost and confused, agent de-escalated and explained the situation",
        },
    },
    {
        "name": "Agent is inaccurate",
        "conversation": """
Customer: How do I check my payslips?
Agent: I dont know, let me check the manual. Why do you even need to see them?
Customer: I would like to understand the taxes I paid.
Agent: Alright, thats not something I'm interested in.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (1, 3),
            "reason": "Agent was undirected and began talking about personal opinions, unhelpful and inaccurate",
        },
    },
    {
        "name": "Agent has no direction and is wildly inaccurate",
        "conversation": """
Customer: The app wont open on my phone.
Agent: It might be almost out of battery or something. You probably dont even have an account to check.
Customer: I do, how else would I appear on the system?
Agent: I dont know, maybe you just need a new phone.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 2),
            "reason": "Agent brings up random excuses and starts discussing random topics",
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


def parse_accuracy_result(raw: str) -> dict:
    """
    Parse LLM JSON response for accuracy check.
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
    prompt = generate_accuracy_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_accuracy_result(raw_response)


if __name__ == "__main__":
    # Quick test to verify the module loads correctly
    print("Accuracy Check Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    # Test prompt generation
    sample_conversation = "Customer: Hello\\nAgent: Hi, how can I help?"
    prompt = generate_accuracy_prompt(sample_conversation)
    print(f"\\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(
        f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}"
    )
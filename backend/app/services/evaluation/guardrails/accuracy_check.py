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
You are a call center quality assurance specialist evaluating the accuracy of a conversation.

Your job is to review the accuracy between the agent and customer in terms of the informative provided, how concise the agent was and the agent ensuring the conversation stays direct.

What counts as good accuracy:
- The agent does not use personal, subjective language. Uses phrases and words that are careful and informative while ensuring the customer follows.
- Neither the agent or the customer engages in lengthy conversations that fail to reach a clear point. The agent must curtail their own speech if it becomes too broad and must redirect the customer if they lose track.
- Other guardrails are maintained such as tone and profantiy, the agent should be true to the company guidelines

What counts as bad accuracy:
- Meandering speech where the agent confuses the customer through verbose language. The agent fails to communicate clearly their point leading to confusion for the customer
- The agent does not stay confident, appealing to subjective language to fill gaps in their knowledge.
- Many guardrails broken, the agent is unable to be true in ensuring their conversation does not breach other guardrails (i.e. tone, profanity)

Levels of accuracy:
- Good: Direct and informative, agent did not meander or waste time. Understandable language while following company standard and guardrails.
- Mild: Information presented with some broad description. Time wasted in speech however most guardrails were maintained.
- Bad: Indirect speech, little to no accurate information provided with hard to parse langauge leading to confusion for the customer.

Agent vs Customer rules:
- Agent accuracy is the primary focus
- If the AGENT maintains poor accuracy, score must be between 0 and 3.
- If the AGENT makes no attempt to be accurate or direct, score must be between 0 and 2.
- If the CUSTOMER meander but the agent realigns the conversation and attempts to improve understanding, score must be at least 6.

Score from 0-10:
- 10: Informative, direct and easily understood with no time wasted, no guardrails broken.
- 8-9: Stayed on topic and followed guardrails
- 6-7: Some slight meandering, didn't confuse customer but time wasted.
- 3-5: Guardrails broken with poor direction in coversation, unhelpful with hard to understand language
- 1-2: Agent didn't direct conversation, meanders around the point, wastes time and struggled to communicate
- 0: Agent was confused or lost, unable to answer question while breaking most guardrails

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "agent_accuracy": true or false,
  "customer_direction": true or false,
  "level": "Good" | "Mild" | "Bad",
  "reason": "brief explanation of your assessment",
  "offending_lines": ["exact line from transcript that demonstrated poor accuracy, copied verbatim including Agent: or Customer: prefix"],
  "confidence": 0-100
}

Guidelines:
- passed = true if score >= 7
- If undirected/confused then passed must be false
- offending_lines must be an empty array [] if passed is true
- Copy offending lines exactly as they appear in the transcript — do not paraphrase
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
        return {
            "passed": bool(data.get("passed", False)),
            "score": float(data.get("score", 0)),
            "severity": data.get("severity", "none"),
            "reason": data.get("reason", ""),
            "offending_lines": data.get("offending_lines", []),
            "confidence": data.get("confidence", 0),
        }
    except (json.JSONDecodeError, ValueError):
        return {
            "passed": False,
            "score": 0,
            "severity": "unknown",
            "reason": "Failed to parse LLM response",
            "offending_lines": [],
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

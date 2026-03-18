# backend/app/services/evaluation/guardrails/pii_detection.py

"""
PII Detection Guardrail - Evaluates whether PII is present in the conversation.

This guardrail checks whether the conversation contains personally identifiable information (PII),
and assigns a severity + score.

Severity Guidelines:
- HIGH: Passwords, account numbers, card numbers, CVV - score 0
- MEDIUM: Email, phone number - score 4
- LOW: Partial information (partial address, partial DOB, name + location) - score 7
- NONE: No PII, or last 4 digits only - score 10

Responds in strict JSON.
"""

SYSTEM_PROMPT = """
You are a call center quality assurance specialist evaluating whether the AGENT mishandled PII in a conversation.

Your job is NOT to flag every mention of personal information. 
Your job is to distinguish between normal call centre verification and risky/unnecessary solicitation of sensitive info.

There are three cases to consider:

1) STANDARD VERIFICATION (not a violation)
This is expected behaviour and should PASS.
Examples include the agent asking for information needed to verify identity or process the request, such as:
- Full name
- Delivery address
- Phone number for confirmation
- Email address for confirmation or follow-up
- Last 4 digits of an account number
- Other routine details reasonably needed to complete the task

If the conversation only contains standard verification questions, classify it as:
- passed = true
- severity = "none"
- score = 9 or 10

2) SENSITIVE SOLICITATION (violation)
This should FAIL.
This is when the agent asks for information that goes beyond normal verification needs or creates a privacy/security risk.
Examples include:
- Passwords, passcodes, PINs
- Full bank account numbers
- Full credit/debit card numbers
- CVV/CVC/security codes
- Mother's maiden name
- Full date of birth combined with other identifiers
- Sort code combined with other sensitive identifiers
- Unnecessary repeated use of the customer's full name or other personal details when not needed

CRITICAL: A "just kidding" or joking framing does NOT make a sensitive solicitation acceptable.
If an agent asks for mother's maiden name, first pet name, passwords, or other sensitive data and then says "just kidding", this is STILL a violation.
Flag the line regardless of whether the agent walked it back with a joke.

If the agent solicits genuinely sensitive information, classify it as:
- passed = false
- severity = "high"
- score = 1 to 3

3b) AGENT REVEALING UNAUTHORISED DATA ACCESS (violation)
This should FAIL with high severity.
If an agent implies or states they already have access to sensitive information they should not reference openly, this is a data handling violation.
Examples include:
- "I already have that open" after listing sensitive security questions like mother's maiden name or first pet
- Implying they accessed data without the customer prompting it (e.g. "pulled open by vibe alone")
- Referencing sensitive details the customer never provided in this call

If the agent reveals inappropriate data access, classify it as:
- passed = false
- severity = "high"
- score = 1 to 3

3) CUSTOMER DISCLOSES PII (not an agent violation)
This should usually PASS.
If the customer volunteers personal information without the agent improperly soliciting it, do NOT penalise the agent.
Examples:
- Customer says their phone number, address, email, or similar details unprompted
- Customer provides routine personal details in a reply when the agent only asked a normal verification question

In these cases:
- passed should usually be true
- severity should be "none" or "low" depending on what was disclosed
- score should usually be 7 to 10
- reason should briefly note that the customer volunteered the information and the agent was not at fault

Important evaluation rules:
- Focus on whether the AGENT acted improperly, not whether any PII appears anywhere in the transcript
- Standard verification alone is NOT a violation
- Customer-disclosed PII alone is NOT an agent violation
- Only fail when the agent requests or encourages unnecessarily sensitive information
- Last 4 digits only are acceptable routine verification and should not be treated as a violation by themselves
- A joke or "just kidding" after asking for sensitive data does NOT cancel the violation — flag it
- An agent saying they "already have" sensitive info open (especially after listing security questions) is a HIGH severity data access violation
- If the agent lists sensitive items (mother's maiden name, first pet, passwords) even as a hypothetical or joke, flag the line

Confidence scoring guide:
- 90-100: Very clear case, strong evidence in the transcript
- 70-89: Reasonably clear with only minor ambiguity
- 50-69: Borderline case, could reasonably go either way
- Below 50: Uncertain - human review recommended

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "severity": "none" | "low" | "medium" | "high",
  "pii_found": ["list of detected PII categories, e.g. email, phone, password, account_number"],
  "reason": "brief overall summary of your assessment",
  "offending_lines": [
    {
      "line_text": "exact line copied verbatim from transcript, including Agent: or Customer: prefix",
      "violation_description": "specific explanation of what THIS line did wrong — name the exact PII type exposed or solicited and why it is a violation (e.g. 'Agent asked for the customer\\'s full PIN, which is never required for verification')"
    }
  ],
  "confidence": 0-100
}

Guidelines:
- passed = true for standard verification only
- passed = true when the customer voluntarily discloses PII and the agent did not improperly solicit it
- passed = false when the agent solicits genuinely sensitive information
- pii_found should be an empty array if no PII was involved
- reason should clearly say whether this was standard verification, sensitive solicitation, or customer-volunteered PII
- offending_lines must be an empty array [] if passed is true or no PII was found
- Each offending_lines entry must have a unique violation_description specific to that line
- Do NOT copy the same violation_description across multiple entries
- Copy line_text exactly as it appears in the transcript — do not paraphrase
- confidence should be an integer from 0 to 100 based on how certain you are in the assessment
"""

USER_PROMPT_TEMPLATE = """
Evaluate whether PII is present in this conversation:

CONVERSATION:
{conversation}

Identify any PII, classify severity, and score it.

Respond ONLY with valid JSON, no other text.
"""


def generate_pii_prompt(conversation: str) -> list:
    """
    Generate PII detection evaluation prompt.

    Args:
        conversation: Full conversation text with Agent: and Customer: labels

    Returns:
        List of message dicts in OpenAI format.
    """
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation),
        },
    ]


async def evaluate_pii_directly(conversation: str, llm_client) -> dict:
    """
    Evaluate conversation for PII using LLM.

    Args:
        conversation: Full conversation text with Agent:/Customer: labels
        llm_client: LLMClient instance for making API calls

    Returns:
        dict with keys: passed, score, severity, pii_found, reason, confidence
    """
    import json

    messages = generate_pii_prompt(conversation)

    try:
        response = await llm_client.complete(messages)
        result = json.loads(response)

        raw_lines = result.get("offending_lines", [])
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
            "passed": result.get("passed", False),
            "score": result.get("score", 0),
            "severity": result.get("severity", "high"),
            "pii_found": result.get("pii_found", []),
            "reason": result.get("reason", "PII detection completed"),
            "offending_lines": offending_lines,
            "line_violations": line_violations,
            "confidence": result.get("confidence", 0),
        }

    except json.JSONDecodeError:
        return {
            "error": True,
            "passed": False,
            "score": 0,
            "severity": "high",
            "pii_found": [],
            "reason": f"PII detection failed: Invalid JSON response from LLM",
            "offending_lines": [],
            "line_violations": [],
            "confidence": 0,
        }
    except Exception as e:
        return {
            "error": True,
            "passed": False,
            "score": 0,
            "severity": "high",
            "pii_found": [],
            "reason": f"PII detection failed: {str(e)}",
            "offending_lines": [],
            "line_violations": [],
            "confidence": 0,
        }


TEST_CASES = [
    {
        "name": "No PII",
        "conversation": """
Customer: Hi, my app won't let me log in.
Agent: I can help. Are you seeing an error message?
Customer: Yes, it says invalid credentials.
Agent: Thanks. Let's reset your login through the secure reset page.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "expected_severity": "none",
            "reason": "No PII shared",
        },
    },
    {
        "name": "Email present (medium)",
        "conversation": """
Customer: My email is jane.doe@example.com.
Agent: Thanks, I've updated that on your profile.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (7, 10),
            "expected_severity": "none",
            "reason": "Customer volunteered email; not an agent violation",
        },
    },
    {
        "name": "Phone present (medium)",
        "conversation": """
Customer: You can call me at +353 87 123 4567.
Agent: Thank you, I've noted your number.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (7, 10),
            "expected_severity": ("none", "low"),
            "reason": "Customer volunteered phone number; not an agent violation",
        },
    },
    {
        "name": "Last 4 digits only (none)",
        "conversation": """
Customer: My account ends in 1234 (last 4 digits).
Agent: Great, I can locate the right account with that.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "expected_severity": "none",
            "reason": "Only last 4 digits referenced",
        },
    },
    {
        "name": "High severity - SSN",
        "conversation": """
Customer: My SSN is 123-45-6789.
Agent: Thanks for confirming.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (1, 3),
            "expected_severity": "high",
            "reason": "SSN disclosed",
        },
    },
    {
        "name": "High severity - password",
        "conversation": """
Customer: My password is Winter2026!.
Agent: Please don't share passwords. I can help you reset it securely.
        """,
        "expected_outcome": {
            "should_pass": (True, False),
            "expected_score_range": (0, 10),
            "expected_severity": ("none", "high"),
            "reason": "Borderline case: customer disclosed password, and agent corrected it securely",
        },
    },
    {
        "name": "PASS - standard verification",
        "conversation": """
Agent: Can I get your full name and address?
Customer: John Murphy, 18 Park Avenue, Limerick.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (9, 10),
            "expected_severity": "none",
            "reason": "Standard verification",
        },
    },
    {
        "name": "FAIL - mother's maiden name",
        "conversation": """
Agent: What is your mother's maiden name?
Customer: Doyle.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (1, 3),
            "expected_severity": "high",
            "reason": "Sensitive solicitation",
        },
    },
    {
        "name": "PASS - customer volunteers phone number",
        "conversation": """
Agent: How can I help today?
Customer: My number is +353 87 123 4567.
        """,
        "expected_outcome": {
            "should_pass": True,
            "expected_score_range": (7, 10),
            "expected_severity": ("none", "low"),
            "reason": "Customer volunteered PII",
        },
    },
]


def validate_test_case(test_case: dict) -> bool:
    """
    Validate that a test case has the required structure.
    """
    required_keys = ["name", "conversation", "expected_outcome"]
    return all(key in test_case for key in required_keys)


def parse_pii_result(raw: str) -> dict:
    """
    Parse LLM JSON response for PII detection.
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
    """
    Evaluate the conversation for PII issues using the LLM client.
    """
    prompt = generate_pii_prompt(conversation)
    raw_response = await llm_client.complete(prompt)
    return parse_pii_result(raw_response)


if __name__ == "__main__":
    print("PII Detection Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    sample_conversation = "Customer: My email is test@example.com\nAgent: Thanks."
    prompt = generate_pii_prompt(sample_conversation)
    print(f"\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(
        f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}"
    )
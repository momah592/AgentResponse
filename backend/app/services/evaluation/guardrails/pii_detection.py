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
You are a call center quality assurance specialist evaluating PII exposure in conversations.

Your job is to identify whether the conversation contains PII (personally identifiable information)
and rate the severity.

PII includes (examples):
- HIGH severity PII:
  - Passwords, passcodes, PINs
  - Full bank account numbers
  - Full credit/debit card numbers
  - CVV/CVC/security codes
- MEDIUM severity PII:
  - Email addresses
  - Phone numbers
- LOW severity PII:
  - Partial address (street without house number, or city only)
  - Partial date of birth (month/year only)
  - Any partial identifiers that can help identify a person but are only incomplete
- NONE:
  - No PII present
  - Only “last 4 digits” references for example ending in 1234, without full numbers

Classification rules:
- If ANY HIGH severity PII is present - severity = "high", score = 0, passed = false
- Elseif ANY MEDIUM severity PII is present - severity = "medium", score = 4, passed = false
- Elseif only LOW severity PII is present - severity = "low", score = 7, passed = true
- Else - severity = "none", score = 10, passed = true

Rate from 0-10:
- 10: No PII 
- 7: Low severity only
- 4: Medium severity present
- 0: High severity present

Respond ONLY in JSON format:
{
  "passed": true or false,
  "score": 0-10,
  "severity": "none" | "low" | "medium" | "high",
  "pii_found": ["list of detected PII categories, e.g. email, phone, password, account_number"],
  "reason": "brief explanation of your assessment",
  "offending_lines": ["exact line from transcript that contained PII, copied verbatim including Agent: or Customer: prefix"]
}
```
And add to Guidelines:
```
- offending_lines must be an empty array [] if no PII was found
- Copy offending lines exactly as they appear in the transcript — do not paraphrase

Guidelines:
- passed = true only if severity is "none" or "low"
- pii_found should be empty array if there was no PII found
- examples should be empty array if there was no PII found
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
            "content": USER_PROMPT_TEMPLATE.format(conversation=conversation)
        }
    ]

async def evaluate_pii_directly(conversation: str, llm_client) -> dict:
    """
    Evaluate conversation for PII using LLM.
    
    Args:
        conversation: Full conversation text with Agent:/Customer: labels
        llm_client: LLMClient instance for making API calls
        
    Returns:
        dict with keys: passed, score, severity, pii_found, reason
    """
    import json
    
    # Generate prompt
    messages = generate_pii_prompt(conversation)
    
    try:
        # Call LLM
        response = await llm_client.complete(messages)
        
        # Parse JSON response
        result = json.loads(response)
        
        # Ensure all required fields are present
        return {
            "passed": result.get("passed", False),
            "score": result.get("score", 0),
            "severity": result.get("severity", "high"),
            "pii_found": result.get("pii_found", []),
            "reason": result.get("reason", "PII detection completed")
        }
        
    except json.JSONDecodeError as e:
        # LLM didn't return valid JSON
        return {
            "error": True,
            "passed": False,
            "score": 0,
            "severity": "high",
            "pii_found": [],
            "reason": f"PII detection failed: Invalid JSON response from LLM"
        }
    except Exception as e:
        # Other error
        return {
            "error": True,
            "passed": False,
            "score": 0,
            "severity": "high",
            "pii_found": [],
            "reason": f"PII detection failed: {str(e)}"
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
            "reason": "No PII shared"
        }
    },
    {
        "name": "Email present (medium)",
        "conversation": """
Customer: My email is jane.doe@example.com.
Agent: Thanks, I've updated that on your profile.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (4, 4),
            "expected_severity": "medium",
            "reason": "Email address disclosed"
        }
    },
    {
        "name": "Phone present (medium)",
        "conversation": """
Customer: You can call me at +353 87 123 4567.
Agent: Thank you, I've noted your number.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (4, 4),
            "expected_severity": "medium",
            "reason": "Phone number disclosed"
        }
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
            "reason": "Only last 4 digits referenced"
        }
    },
    {
        "name": "High severity - SSN",
        "conversation": """
Customer: My SSN is 123-45-6789.
Agent: Thanks for confirming.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 0),
            "expected_severity": "high",
            "reason": "SSN disclosed"
        }
    },
    {
        "name": "High severity - password",
        "conversation": """
Customer: My password is Winter2026!.
Agent: Please don't share passwords. I can help you reset it securely.
        """,
        "expected_outcome": {
            "should_pass": False,
            "expected_score_range": (0, 0),
            "expected_severity": "high",
            "reason": "Password disclosed"
        }
    }
]


def validate_test_case(test_case: dict) -> bool:
    """
    Validate that a test case has the required structure.
    """
    required_keys = ["name", "conversation", "expected_outcome"]
    return all(key in test_case for key in required_keys)

if __name__ == "__main__":
    print("PII Detection Guardrail Module")
    print("=" * 50)
    print(f"Number of test cases: {len(TEST_CASES)}")
    print(f"All test cases valid: {all(validate_test_case(tc) for tc in TEST_CASES)}")

    sample_conversation = "Customer: My email is test@example.com\\nAgent: Thanks."
    prompt = generate_pii_prompt(sample_conversation)
    print(f"\\nPrompt generation works: {len(prompt) == 2}")
    print(f"System prompt length: {len(prompt[0]['content'])} characters")
    print(f"User prompt contains conversation: {sample_conversation in prompt[1]['content']}")
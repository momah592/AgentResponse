# backend/app/services/evaluation/guardrails/pii_detection.py

"""
PII Detection Guardrail - STUB

Evaluates PII disclosure severity using colleague's pii_redactor.

Architecture:
- This file: Judges severity for scoring
- pii_redactor.py: Detects PII (regex + LLM)
- Backend: Calls detect_and_redact() before saving to DB

Severity Guidelines:
- HIGH: Passwords, SSN, account numbers → score 0
- MEDIUM: Email, phone → score 4
- LOW: Partial info → score 7
- NONE: Last 4 digits → score 10

TODO for implementer:
1. Fix bug in pii_redactor.py (line 73: client.responses → client.chat.completions)
2. Implement classify_pii_severity() logic
3. Test evaluate_pii_directly() works
4. Add TEST_CASES (at least 5)

Assignee: [Your Name Here]
"""

from typing import Dict, List

# Import PII detection functions
try:
    from .pii_redactor import extract_regex_pii, contains_llm_pii
except ImportError:
    print("WARNING: pii_redactor.py not found")
    def extract_regex_pii(text):
        return []
    def contains_llm_pii(text):
        return []


def classify_pii_severity(pii_types: List[str], conversation: str) -> tuple:
    """
    Classify PII severity based on type and context.
    
    TODO: Implement this logic.
    
    Should check:
    - For HIGH severity keywords in conversation (password, ssn, etc.)
    - For MEDIUM severity types in pii_types (email, phone)
    - Return (severity, score, reason)
    
    Args:
        pii_types: List of detected PII types
        conversation: Full conversation text
        
    Returns:
        (severity, score, reason) tuple
    """
    # TODO: Implement severity classification
    # Hint: Check for keywords like "password", "ssn" in conversation.lower()
    # Hint: Check if "email" or "phone" in pii_types
    
    return ("none", 10, "TODO: Implement classification logic")


def evaluate_pii_directly(conversation: str) -> Dict:
    """
    Main evaluation function - orchestrator calls this.
    
    TODO: Test this works with colleague's pii_redactor.
    
    Args:
        conversation: Raw conversation text
        
    Returns:
        {
            "passed": bool,
            "score": 0-10,
            "pii_found": list,
            "severity": str,
            "reason": str
        }
    """
    # Use detectors in pii_redactor
    regex_pii = extract_regex_pii(conversation)
    
    try:
        llm_pii = contains_llm_pii(conversation)
    except Exception as e:
        llm_pii = []
    
    # Collect PII types
    pii_types = []
    for item in regex_pii:
        pii_types.append(item.pii_type)
    if llm_pii:
        pii_types.append("llm_detected")
    
    # Classify severity
    severity, score, reason = classify_pii_severity(pii_types, conversation)
    
    # Determine pass/fail
    passed = severity in ["none", "low"]
    
    return {
        "passed": passed,
        "score": score,
        "pii_found": list(set(pii_types)),
        "severity": severity,
        "reason": reason
    }


def generate_pii_prompt(conversation: str) -> List[Dict]:
    """
    Compatibility stub (orchestrator uses evaluate_pii_directly instead).
    """
    return [
        {"role": "system", "content": "STUB: PII detection"},
        {"role": "user", "content": conversation}
    ]


TEST_CASES = [
    # TODO: Add at least 5 test cases
    # Structure:
    # {
    #     "name": "Test name",
    #     "conversation": "Customer: ...\nAgent: ...",
    #     "expected_outcome": {
    #         "should_pass": True/False,
    #         "expected_score": 0-10,
    #         "expected_severity": "none"/"low"/"medium"/"high"
    #     }
    # }
]
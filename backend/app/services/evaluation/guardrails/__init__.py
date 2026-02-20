"""
Guardrails package for call center conversation evaluation.

This package contains:
- transcribe.py: Audio transcription and speaker annotation
- pii_detection.py: Personal information detection guardrail
- tone_analysis.py: Agent tone evaluation guardrail
- completeness_check.py: Response completeness guardrail
- accuracy_check.py: Information accuracy guardrail
- profanity_check.py: Profanity detection guardrail (optional)

Usage:
    from app.services.evaluation.guardrails import pii_detection
    
    prompt = pii_detection.generate_pii_prompt(conversation)
"""

# Import all guardrail modules
from . import transcribe
from . import pii_redactor
from . import tone_analysis
from . import completeness_check
from . import accuracy_check
from . import profanity_check

# Define public API
__all__ = [
    'transcribe',
    'pii_redactor',
    'tone_analysis',
    'completeness_check',
    'accuracy_check',
    'profanity_check'
]
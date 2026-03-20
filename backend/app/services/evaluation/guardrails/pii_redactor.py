import os
import re
from dataclasses import dataclass
from dotenv import load_dotenv
from openai import OpenAI
load_dotenv()

@dataclass
class DetectedPII:
    pii_type: str
    value: str
    start: int
    end: int

phone_regex = re.compile(
    r"""(?x)
    (?<!\w)
    (?:\+?\d{1,3}[\s.-]?)?
    (?:\(?\d{2,4}\)?[\s.-]?)?
    \d{3,4}[\s.-]?\d{3,4}
    (?!\w)
    """
)

email_regex = re.compile(
    r"""(?ix)
    \b
    [A-Z0-9._%+-]+
    @
    [A-Z0-9.-]+
    \.
    [A-Z]{2,}
    \b
    """
)

def contains_regex_PII(transcription):
    if email_regex.search(transcription):
        return True, "email"
    if phone_regex.search(transcription):
        return True, "phone"
    return False, None

def extract_regex_pii(transcription):
    detected = []
    
    # phones
    for match in phone_regex.finditer(transcription):
        value = match.group(0).strip()
        digits_only = re.sub(r"\D", "", value)
        if 7 <= len(digits_only) <= 15:
            detected.append(DetectedPII("phone", value, match.start(), match.end()))
    
    # emails
    for match in email_regex.finditer(transcription):
        detected.append(DetectedPII("email", match.group(0), match.start(), match.end()))
    
    return detected

def contains_llm_pii(transcription):
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    client = OpenAI(api_key=api_key)
    response = client.chat.completions.create(  # ← FIXED: was client.responses.create
        model="gpt-4o-mini",
        messages=[  # ← FIXED: was input=
            {
                "role": "system",
                "content": (
                    "You are a content redactor. Find two categories in the text:\n"
                    "1. PII: emails and phone numbers\n"
                    "2. Profanity: swear words, slurs, explicit language\n\n"
                    "Return ONLY:\n"
                    "- NONE (if nothing found)\n"
                    "- Each PII value on its own line (exact text)\n"
                    "- Each profanity item prefixed with 'PROFANITY:' on its own line\n"
                    "No extra text."
                ),
            },
            {"role": "user", "content": transcription},
        ],
    )
    
    output = response.choices[0].message.content.strip()  # ← FIXED: was response.output_text.strip()
    
    if output.upper() == "NONE":
        return []
    
    lines = [line.strip() for line in output.splitlines() if line.strip()]
    return lines  

def find_span(text, value):
    """Find first occurrence of value in text"""
    start = text.find(value)
    if start >= 0:
        return start, start + len(value)
    return -1, -1

def redact_pii(transcription, detected_list):
    """
    Replace detected PII with readable labels instead of raw values.
    """
    detected_sorted = sorted(detected_list, key=lambda d: d.start, reverse=True)
    redacted = transcription

    for d in detected_sorted:
        if d.start >= 0 and d.end >= 0:
            if d.pii_type == "email":
                replacement = "[email]"
            elif d.pii_type == "phone":
                replacement = "[phone number]"
            elif d.pii_type == "profanity":
                replacement = "[profanity]"
            else:
                replacement = "[pii]"

            redacted = (
                redacted[:d.start]
                + replacement
                + redacted[d.end:]
            )

    return redacted


def detect_and_redact(transcription, use_llm=True):
    detected = extract_regex_pii(transcription)
    regex_values = {d.value for d in detected}
    
    if use_llm:
        llm_values = contains_llm_pii(transcription) 
        
        for value in llm_values:
            if value.startswith("PROFANITY:"):
                profanity_value = value[len("PROFANITY:"):].strip()
                start, end = find_span(transcription, profanity_value)
                if start >= 0:
                    detected.append(DetectedPII("profanity", profanity_value, start, end))
            elif value not in regex_values:  
                start, end = find_span(transcription, value)
                if start >= 0:
                    detected.append(DetectedPII("llm", value, start, end))
    
    redacted = redact_pii(transcription, detected)
    return redacted

def redact_file(filepath, output_path=None, use_llm=True):
    with open(filepath, "r", encoding="utf-8") as f:
        transcription = f.read()
    
    redacted = detect_and_redact(transcription, use_llm=use_llm)
    
    if output_path:
        with open(output_path, "w", encoding="utf-8") as f:
            f.write(redacted)
    
    return redacted


def redact_transcript_output_file(input_path: str, output_path: str, use_llm: bool = True) -> str:
    return redact_file(input_path, output_path=output_path, use_llm=use_llm)
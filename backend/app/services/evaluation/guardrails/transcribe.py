from faster_whisper import WhisperModel

from openai import OpenAI
from pydantic import BaseModel

import os
from dotenv import load_dotenv
load_dotenv()

# Create format for raw script to become annotated script
class ReviewOutput(BaseModel):
        scriptOut: str

# Load Whisper model once at startup, not on every request
_whisper_model = WhisperModel("base", device="cpu", compute_type="int8")

# Uses whisper to convert an audio file at a specified path into text
def speechToText(audioPath):
    # Transcribe audio
    segments, info = _whisper_model.transcribe(audioPath)
    
    # Collect text from all segments
    text = " ".join([segment.text for segment in segments])
    
    return text

# Writes raw text from audio into new text file
def createNewScriptFile(textPath, text):
    with open(textPath, "w") as file:
        file.write(text)

# Uses an LLM to turn raw text file from audio into annotated script to be read by another LLM and assessed
def rawTextToAnnotatedScript(filepath):

    f = open(filepath, "r")
    user_input = f.read()

    # Strip whitespace to prevent illegal header errors
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    client = OpenAI(api_key=api_key)

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are processing a raw call centre transcript from a speech-to-text engine. "
                    "Do the following in a single pass:\n\n"
                    "1. CORRECT transcription errors: Fix only obvious speech-to-text mistakes where "
                    "the intended word is clear from context (e.g. 'cost' -> 'cause', misheard words). "
                    "Do NOT rephrase, reword, or improve the language — only fix clear transcription mistakes.\n\n"
                    "2. ANNOTATE speakers: Label each line with either 'Agent:' or 'Customer:' based on context. "
                    "Call centre agents typically greet, ask verification questions, and provide solutions. "
                    "Customers describe problems and ask questions.\n\n"
                    "Return ONLY the corrected, annotated transcript. "
                    "No explanations, no preamble, and no markdown formatting or code fences."
                ),
            },
            {
                "role": "user",
                "content": user_input,
            },
        ],
    )

    result = response.choices[0].message.content.strip()

    # Strip markdown code fences if the LLM includes them despite instructions
    if result.startswith("```"):
        lines = result.split("\n")
        result = "\n".join(lines[1:-1]).strip()

    f = open(filepath, "w")
    f.write(result)
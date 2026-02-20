from faster_whisper import WhisperModel

from openai import OpenAI
from pydantic import BaseModel

import os
from dotenv import load_dotenv
load_dotenv()

# Create format for raw script to become annotated script
class ReviewOutput(BaseModel):
        scriptOut: str

# Uses whisper to convert an audio file at a specified path into text
def speechToText(audioPath):
    # Load the model (consider moving this outside if calling multiple times)
    model = WhisperModel("base", device="cpu", compute_type="int8")
    
    # Transcribe audio
    segments, info = model.transcribe(audioPath)
    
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
                "You are a text analyser that will read a text file "
                "and review each sentence to determine whether they "
                "were said by a call centre agent or by a bank user. "
                "You should convert the text file into a script with"
                " each line annotated with the word \"Agent\" or \"Customer\"."
                ),
            },
            {
                "role": "user",
                "content": user_input,
            },
        ],
    )

    f = open(filepath, "w")
    f.write(response.choices[0].message.content)
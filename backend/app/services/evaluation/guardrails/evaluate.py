

import os
from pydantic import BaseModel

import guardRail as gr
import transcribe as ts

# Create format for LLM Output
class ReviewOutput(BaseModel):
        textReview: str
        rating: int

# import API key
from dotenv import load_dotenv
load_dotenv()

# Get the directory where this script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# Creates final text file that acts as output for the whole system. Takes in each guardrail anaylsis to combine
# into final file and save results and metrics
def createOutputFile(analysis0, analysis1, analysis2):
    
    output_dir = os.path.join(SCRIPT_DIR, "outputText")
    os.makedirs(output_dir, exist_ok=True)
    
    finalText = f"""
Analysis Of Call Centre Audio File:\n\n
General Review:\n {analysis0}\n
Tone Review:\n {analysis1}\n
Profanity Review:\n {analysis2}\n
                """
    output_path = os.path.join(output_dir, "review.txt")
    with open(output_path, "w") as file:
        file.write(finalText)


# Full evaluate function. Takes in audio path and produces the analysis as a text file saved onto the machine
def evaluate(audioPath):

    # Normalize path separators (handles both Windows and Linux)
    audioPath = audioPath.replace("\\", "/")

    # GET AUDIO TRANSCRIPTION
    scriptOfAudio = ts.speechToText(audioPath)
    
    # Create script-Text in guardrails folder
    script_dir = os.path.join(SCRIPT_DIR, "script-Text")
    os.makedirs(script_dir, exist_ok=True)
    textPath = os.path.join(script_dir, "textOfConversation.txt")
    
    ts.createNewScriptFile(textPath, scriptOfAudio)
    ts.rawTextToAnnotatedScript(textPath)

    #Guardrail 0 - General Analysis
    generalAnalysis = gr.generalAnalysisGuardrail(textPath)

    #Guardrail 1 - Tone Analysis
    toneAnalysis = gr.toneGuardrail(textPath)

    #Guardrail 2 - Profanity Analysis
    profanityAnalysis = gr.profanityGuardrail(textPath)

    createOutputFile(generalAnalysis, toneAnalysis, profanityAnalysis)

evaluate(input("Audio Path: "))
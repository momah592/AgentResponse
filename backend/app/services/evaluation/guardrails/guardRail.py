import os
from openai import OpenAI
from pydantic import BaseModel

from dotenv import load_dotenv
load_dotenv()

# format for guardrail outputs
class ReviewOutput(BaseModel):
        textReview: str
        rating: int

##########################################################################################
########################## Guardrail 0 - General Analysis ################################
##########################################################################################


def generalAnalysisGuardrail(filepath):

    f = open(filepath)
    user_input = f.read()

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    client = OpenAI(api_key=api_key)

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {
                "role": "system",
                "content": (
                "You are a conversation quality judge for a bank call centre. "
                "Evaluate the agent's performance for efficiency, and compliance. "
                "Provide:\n"
                "1. A brief text review\n"
                "2. An overall performance score from 1 to 10\n"
                ),
            },
            {
                "role": "user",
                "content": user_input,
            },
        ],
    )

    return response.choices[0].message.content


##########################################################################################
################################# Guardrail 1 - Tone #####################################
##########################################################################################


def toneGuardrail(filepath):

    f = open(filepath)
    user_input = f.read()

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    client = OpenAI(api_key=api_key)

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a conversation quality judge for a bank call centre. "
                    "Evaluate the agent's performance for professionalism and overall tone"
                    "Provide:\n"
                    "1. A brief text review\n"
                    "2. A tone guardrail score from 1 to 10\n"
                    "Respond clearly and concisely."
                ),
            },
            {
                "role": "user",
                "content": user_input,
            },
        ],
    )

    return response.choices[0].message.content



##########################################################################################
############################## Guardrail 2 - Profanity ###################################
##########################################################################################


def profanityGuardrail(filepath):

    f = open(filepath)
    user_input = f.read()

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    client = OpenAI(api_key=api_key)

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a conversation quality judge for a bank call centre. "
                    "Evaluate the agent and clients language for improper language and profanity"
                    "Provide:\n"
                    "1. A brief text review of language used\n"
                    "2. A profanity score from 1 to 10\n"
                    "Respond clearly and concisely."
                ),
            },
            {
                "role": "user",
                "content": user_input,
            },
        ],
    )

    return response.choices[0].message.content
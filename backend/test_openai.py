# test_openai.py
import os
from pathlib import Path
from dotenv import load_dotenv
import httpx
from openai import OpenAI


# Load environment variables

dotenv_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path)

api_key = os.getenv("OPENAI_API_KEY")
if not api_key:
    raise ValueError(
        f"OPENAI_API_KEY not found. Check your .env file at {dotenv_path.resolve()}"
    )

api_key = api_key.strip()  # Remove any hidden spaces/newlines
print(f".env file loaded from: {dotenv_path.resolve()}")
print(f"API key loaded? {'Yes' if api_key else 'No'}")


# Initialize OpenAI client
# Force HTTP/1.1 to avoid LocalProtocolError on Windows
client = OpenAI(api_key=api_key, http_client=httpx.Client(http2=False))


# Test Responses API

try:
    response = client.responses.create(
        model="gpt-4o-mini",
        input="Say 'API connection successful!'"
    )
    print("Responses API Success!")
    print(response.output_text)
except Exception as e:
    print(f"Responses API Error: {e}")


# Test Chat Completion API

try:
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": "Say 'API connection successful!' if you receive this."}
        ],
        max_tokens=50
    )
    print("Chat Completion Success!")
    print(f"Response: {response.choices[0].message.content}")
    print(f"Tokens used: {response.usage.total_tokens}")
    print(f"Cost: ${response.usage.total_tokens * 0.00000015:.6f}")  # GPT-4o-mini pricing
except Exception as e:
    print(f" Chat Completion Error: {e}")
    print("\nCommon issues:")
    print("1. API key not set in .env or contains extra spaces")
    print("2. Invalid API key")
    print("3. Firewall / Proxy / Antivirus blocking requests")
    print("4. OneDrive path issues (try moving project to C:\\SWENG2026)")

# backend/app/services/llm/llm_client.py

from openai import OpenAI
import httpx
import os
import json
import time
from pathlib import Path
from typing import List, Dict, Optional
from dotenv import load_dotenv


class LLMClient:
    """
    Client for interacting with LLM providers (OpenAI, Anthropic, etc.)
    Handles retries, error handling, and response parsing.
    """

    def __init__(self):
        """Initialize OpenAI client safely"""

        # --- Load .env explicitly (important for PowerShell / OneDrive) ---
        dotenv_path = Path(__file__).resolve().parents[4] / ".env"
        load_dotenv(dotenv_path)

        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError(
                f"OPENAI_API_KEY not found. Expected in {dotenv_path}"
            )

        api_key = api_key.strip()  # critical fix

        # --- Force HTTP/1.1 + timeout (Windows-safe) ---
        http_client = httpx.Client(
            http2=False,
            timeout=30.0
        )

        self.client = OpenAI(
            api_key=api_key,
            http_client=http_client
        )

        self.default_model = "gpt-4o-mini"
        self.max_retries = 3

    def complete(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 500
    ) -> str:
        """
        Send messages to LLM and get response.
        """
        model = model or self.default_model

        for attempt in range(self.max_retries):
            try:
                response = self.client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=temperature,
                    max_tokens=max_tokens
                )

                content = response.choices[0].message.content

                tokens_used = response.usage.total_tokens
                cost = self._calculate_cost(tokens_used, model)
                print(f"[LLM] Tokens: {tokens_used}, Cost: ${cost:.6f}")

                return content

            except Exception as e:
                print(f"[LLM] Attempt {attempt + 1} failed: {e}")

                if attempt < self.max_retries - 1:
                    wait_time = 2 ** attempt
                    print(f"[LLM] Retrying in {wait_time}s...")
                    time.sleep(wait_time)
                else:
                    raise Exception(
                        f"LLM call failed after {self.max_retries} attempts"
                    ) from e

    def complete_json(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None
    ) -> Dict:
        """
        Get JSON response from LLM and parse it safely.
        """
        if messages and messages[-1]["role"] == "user":
            messages[-1]["content"] += (
                "\n\nRespond with valid JSON only. No markdown."
            )

        response_text = self.complete(
            messages,
            model=model,
            temperature=0.3
        )

        try:
            cleaned = response_text.strip()

            if cleaned.startswith("```"):
                cleaned = cleaned.split("```")[1]

            return json.loads(cleaned.strip())

        except json.JSONDecodeError as e:
            print(f"[LLM] Invalid JSON:\n{response_text}")
            raise Exception("LLM returned invalid JSON") from e

    def _calculate_cost(self, tokens: int, model: str) -> float:
        """
        Estimate token cost.
        """
        cost_per_token = 0.375 / 1_000_000
        return tokens * cost_per_token


# Singleton instance (safe now)
llm_client = LLMClient()

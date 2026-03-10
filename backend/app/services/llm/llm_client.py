from openai import AsyncOpenAI
from anthropic import AsyncAnthropic
import httpx
import os
import json
import asyncio  
from pathlib import Path
from typing import List, Dict, Optional
from dotenv import load_dotenv


class LLMClient:
    """
    Async client for interacting with LLM providers.
    
    Handles retries, error handling, and response parsing.
    Designed to work with EvaluationOrchestrator for parallel guardrail execution.
    """

    def __init__(self, model: str):
        """
        Initialize OpenAI client.
        
        Args:
            model: Model name to use (default: gpt-4o-mini)
        """
        # Load .env explicitly
        dotenv_path = Path(__file__).resolve().parents[4] / ".env"
        # load_dotenv(dotenv_path)
        load_dotenv()

        # Force HTTP/1.1 + timeout (Windows-safe)
        http_client = httpx.AsyncClient(  
            http2=False,
            timeout=30.0
        )

        if "gpt" in model:
            api_key = os.getenv("OPENAI_API_KEY")
            if not api_key:
                raise ValueError(
                    f"OPENAI_API_KEY not found. Expected in {dotenv_path}"
                )
            
            self.client = AsyncOpenAI(  
                api_key=api_key.strip(),
                http_client=http_client
            )

        elif "claude" in model:
            api_key = os.getenv("ANTHROPIC_API_KEY")
            if not api_key:
                raise ValueError(
                    f"ANTHROPIC_API_KEY not found. Expected in {dotenv_path}"
                )
            self.client = AsyncAnthropic(api_key=api_key.strip())

        self.model = model  
        self.max_retries = 3

    async def complete(  
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.3,  # ← Lowered for consistency
        max_tokens: int = 1000,  # ← Increased for guardrails
        force_json: bool = True  # ← New parameter
    ) -> str:
        """
        Send messages to LLM and get response.
        
        Args:
            messages: List of message dicts
            model: Override default model
            temperature: 0-1, lower = more consistent
            max_tokens: Max response length
            force_json: If True, forces JSON response format
            
        Returns:
            Response content as string
        """
        model = model or self.model

        for attempt in range(self.max_retries):
            try:
                api_params = {
                    "model": model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens
                }
                
                if force_json and "gpt-4o-mini" in model:
                    api_params["response_format"] = {"type": "json_object"}
                
                if "gpt-4o-mini" in model:

                    response = await self.client.chat.completions.create(**api_params)

                    content = response.choices[0].message.content
                    tokens_used = response.usage.total_tokens


                elif "claude-sonnet-4-5" in model:
                    # Extract system message if present — Anthropic requires it as top-level param
                    system_prompt = None
                    claude_messages = []
                    for msg in messages:
                        if msg["role"] == "system":
                            system_prompt = msg["content"]
                        else:
                            claude_messages.append(msg)

                    claude_params = {
                        "model": model,
                        "messages": claude_messages,
                        "max_tokens": max_tokens,
                        "temperature": temperature
                    }
                    if system_prompt:
                        claude_params["system"] = system_prompt

                    response = await self.client.messages.create(**claude_params)

                    content = response.content[0].text
                    tokens_used = (
                        response.usage.input_tokens +
                        response.usage.output_tokens
                    )

                cost = self._calculate_cost(tokens_used, model)
                print(f"[LLM] Model: {model}, Tokens: {tokens_used}, Cost: ${cost:.6f}")

                return content

            except Exception as e:
                print(f"[LLM] Attempt {attempt + 1}/{self.max_retries} failed: {e}")

                if attempt < self.max_retries - 1:
                    wait_time = 2 ** attempt
                    print(f"[LLM] Retrying in {wait_time}s...")
                    await asyncio.sleep(wait_time)  # ← async sleep
                else:
                    raise Exception(
                        f"LLM call failed after {self.max_retries} attempts: {str(e)}"
                    ) from e

    async def complete_json(  
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None
    ) -> Dict:
        """
        Get JSON response from LLM and parse it safely.
        
        This is the method guardrails should use!
        
        Args:
            messages: List of message dicts
            model: Override default model
            
        Returns:
            Parsed JSON as dict
        """
        # Remind LLM to return JSON
        if messages and messages[-1]["role"] == "user":
            messages[-1]["content"] += (
                "\n\nRespond with valid JSON only. No markdown, no explanation."
            )

        # Get response (already forced to JSON format)
        response_text = await self.complete( 
            messages,
            model=model,
            temperature=0.3,
            force_json=True
        )

        try:
            cleaned = response_text.strip()

            # Remove markdown code blocks if present
            if cleaned.startswith("```"):
                # Extract content between ``` markers
                parts = cleaned.split("```")
                if len(parts) >= 2:
                    cleaned = parts[1]
                    # Remove "json" language marker if present
                    if cleaned.startswith("json"):
                        cleaned = cleaned[4:]
                cleaned = cleaned.strip()

            # Parse JSON
            return json.loads(cleaned)

        except json.JSONDecodeError as e:
            print(f"[LLM] Invalid JSON received:")
            print(f"Raw response: {response_text}")
            print(f"Cleaned: {cleaned}")
            raise Exception(f"LLM returned invalid JSON: {str(e)}") from e

    def _calculate_cost(self, tokens: int, model: str) -> float:
        """
        Estimate token cost based on model.
        
        Args:
            tokens: Total tokens used
            model: Model name
            
        Returns:
            Estimated cost in USD
        """
        # Updated pricing (as of Feb 2024)
        # gpt-4o-mini: $0.15/1M input, $0.60/1M output
        # Simplified: average to $0.375/1M
        if "gpt-4o-mini" in model or "claude-sonnet-4-5" in model:
            cost_per_token = 0.375 / 1_000_000
        elif "ft:" in model:  # Fine-tuned models cost 2x
            cost_per_token = 0.75 / 1_000_000

        else:
            cost_per_token = 0.5 / 1_000_000  # Default estimate
        
        return tokens * cost_per_token
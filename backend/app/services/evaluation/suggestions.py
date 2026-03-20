from typing import List, Dict, Any
import json
import logging

logger = logging.getLogger(__name__)

SUGGESTION_PROMPT_TEMPLATE = """You are an expert call centre quality coach.

A guardrail violation was detected in a call centre interaction. Provide one clear, specific, actionable suggestion for how the agent can improve on their next call.

Guardrail: {guardrail_name}
Violation details: {violation_details}
Agent response excerpt: {agent_excerpt}

Respond with ONLY a JSON object:
{{
  "guardrail": "{guardrail_name}",
  "issue": "",
  "suggestion": "",
  "priority": "high" | "medium" | "low"
}}
"""


async def generate_suggestions(
    llm_client, guardrail_results: Dict[str, Any], conversation: str
) -> List[Dict[str, Any]]:
    """
    Generate improvement suggestions for each failed guardrail.
    """
    suggestions: List[Dict[str, Any]] = []

    for guardrail_name, result in guardrail_results.items():
        if result.get("passed") is True:
            continue

        messages = [
            {
                "role": "system",
                "content": "You are a call centre quality coach. Respond only in JSON.",
            },
            {
                "role": "user",
                "content": SUGGESTION_PROMPT_TEMPLATE.format(
                    guardrail_name=guardrail_name,
                    violation_details=result.get("reason", "No details provided"),
                    agent_excerpt=conversation[:500],
                ),
            },
        ]

        try:
            response_text = await llm_client.complete(messages, force_json=True)
            parsed = json.loads(response_text)

            if isinstance(parsed, dict):
                suggestions.append(parsed)
            else:
                logger.warning(
                    f"Suggestion response for {guardrail_name} was not a JSON object: {parsed}"
                )

        except Exception as e:
            logger.warning(f"Failed to generate suggestion for {guardrail_name}: {e}")
            continue

    return suggestions

import json
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)

META_JUDGE_SYSTEM_PROMPT = """ You are a meta-evaluator.
Two AI models have independently evaluated the same call centre
conversation against a specific guardrail. Your job is to review
both evaluations and produce a final, authoritative verdict.

When deciding:

  If both models AGREE on pass/fail, you MUST respect that consensus.
  Only adjust the score if one model provides clearly stronger evidence —
  and even then, keep the final score within 2 points of the average.

  If they DISAGREE on pass/fail, explain clearly which model's reasoning
  was stronger and side with the better-evidenced verdict.

  Do not override a unanimous pass/fail decision from both models.

Keep your reasoning concise — maximum 3 sentences.

Return JSON only with this exact structure:
{
  "final_score": <0-10>,
  "final_passed": <true/false>,
  "agreed": <true if both models gave the same pass/fail, false if they disagreed>,
  "reasoning": "",
  "confidence": <0-100, higher when both models agreed>
}
"""


def generate_meta_judge_prompt(
    guardrail_name: str,
    model1_name: str,
    model1_result: Dict[str, Any],
    model2_name: str,
    model2_result: Dict[str, Any],
) -> list:
    """Build the messages list for a meta-judge API call.

    Args:
        guardrail_name: Name of the guardrail being adjudicated.
        model1_name: Display name of the first model.
        model1_result: Evaluation result dict from model 1.
        model2_name: Display name of the second model.
        model2_result: Evaluation result dict from model 2.

    Returns:
        A two-element messages list ready for the chat completions API.
    """

    user_content = f"""
Guardrail being evaluated: {guardrail_name}

{model1_name} evaluation:
{json.dumps(model1_result, indent=2)}

{model2_name} evaluation:
{json.dumps(model2_result, indent=2)}

Produce your final verdict.
"""
    return [
        {"role": "system", "content": META_JUDGE_SYSTEM_PROMPT},
        {"role": "user", "content": user_content},
    ]


def parse_meta_judge_result(response: str) -> Dict[str, Any]:

    try:
        cleaned = response.strip()
        if cleaned.startswith("```"):
            parts = cleaned.split("```")
            cleaned = parts[1].lstrip("json").strip()

        result = json.loads(cleaned)

        result.setdefault("final_score", 0)
        result.setdefault("final_passed", False)
        result.setdefault("agreed", False)
        result.setdefault("reasoning", "No reasoning provided")
        result.setdefault("confidence", 50)

        return result

    except Exception as e:
        logger.error(f"[MetaJudge] Failed to parse response: {e}")
        return {
            "final_score": 0,
            "final_passed": False,
            "agreed": False,
            "reasoning": "Parse error — falling back to model 1 result",
            "confidence": 0,
            "error": str(e),
        }

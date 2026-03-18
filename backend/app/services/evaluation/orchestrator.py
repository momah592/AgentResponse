# backend/app/services/evaluation/orchestrator.py

import asyncio
import json
from typing import Dict, Any
from app.services.evaluation.suggestions import generate_suggestions
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.guardrails import (
    pii_detection,
    tone_analysis,
    completeness_check,
    accuracy_check,
    profanity_check,
)
from app.services.evaluation.meta_judge import (
    generate_meta_judge_prompt,
    parse_meta_judge_result,
)
from app.services.evaluation.metrics.resolution_estimator import (
    generate_resolution_prompt,
    parse_resolution_result,
)
from app.services.evaluation.metrics.response_quality import (
    generate_response_quality_prompt,
    parse_response_quality_result,
)

from app.services.carbon_tracker import track_emissions

# Model Names
MODEL_1 = "gpt-4o-mini"
MODEL_1_DISPLAY = "GPT-4o-mini"

MODEL_2 = "claude-sonnet-4-5"
MODEL_2_DISPLAY = "Claude Sonnet"


class EvaluationOrchestrator:
    """
    Orchestrates evaluation of call center conversations.

    Runs all guardrails in parallel and calculates overall score.
    Even if some guardrails fail, continues with others.

    Guardrails:
    - PII Detection (35%)
    - Accuracy (25%)
    - Completeness (20%)
    - Tone (10%)
    - Profanity (10%)

    Metrics (informational only, do not affect overall_score or compliance_status):
    - Resolution Estimator
    """

    def __init__(self, llm_client: LLMClient = None):

        if llm_client is None:
            llm_client = LLMClient(model="gpt-4o-mini")

        self.llm_client = llm_client
        self.llm_client_2 = LLMClient(model="claude-sonnet-4-5")

        self.weights = {
            "pii_detection": 0.35,
            "accuracy": 0.25,
            "completeness": 0.20,
            "tone": 0.10,
            "profanity": 0.10,
        }

    async def _evaluate_guardrail_both_models(
        self, guardrail_name: str, prompt: list
    ) -> dict:
        model1_raw, model2_raw = await asyncio.gather(
            self.llm_client.complete(prompt, force_json=True),
            self.llm_client_2.complete(prompt, force_json=True),
        )

        model1_result = self._parse_json(model1_raw)
        model2_result = self._parse_json(model2_raw)

        meta_prompt = generate_meta_judge_prompt(
            guardrail_name,
            MODEL_1_DISPLAY,
            model1_result,
            MODEL_2_DISPLAY,
            model2_result,
        )

        meta_raw = await self.llm_client.complete(meta_prompt, force_json=True)
        meta_result = parse_meta_judge_result(meta_raw)

        if model1_result.get("passed") != model2_result.get("passed"):
            import logging

            logging.getLogger(__name__).info(
                f"[ModelComparison] Models disagreed on {guardrail_name}: "
                f"{MODEL_1_DISPLAY}={model1_result.get('passed')} "
                f"{MODEL_2_DISPLAY}={model2_result.get('passed')}"
            )

        return {
            MODEL_1_DISPLAY: model1_result,
            MODEL_2_DISPLAY: model2_result,
            "meta_judge": meta_result,
            "_interim_passed": meta_result["final_passed"],
            "_interim_score": meta_result["final_score"],
        }

    @track_emissions
    async def evaluate(self, conversation: str) -> Dict[str, Any]:
        """
        Evaluate a conversation with all 5 guardrails.

        Args:
            conversation: Full conversation text

        Returns:
            Complete evaluation results
        """
        # For PII, use direct evaluation (more efficient)
        pii_task = self._run_pii_detection(conversation)

        tone_task = self._evaluate_guardrail_both_models(
            "tone_analysis", tone_analysis.generate_tone_prompt(conversation)
        )

        completeness_task = self._evaluate_guardrail_both_models(
            "completeness",
            completeness_check.generate_completeness_prompt(conversation),
        )

        accuracy_task = self._evaluate_guardrail_both_models(
            "accuracy", accuracy_check.generate_accuracy_prompt(conversation)
        )

        profanity_task = self._evaluate_guardrail_both_models(
            "profanity_check", profanity_check.generate_profanity_prompt(conversation)
        )

        resolution_task = self._run_metric(
            "resolution", generate_resolution_prompt(conversation)
        )

        response_quality_task = self._run_metric(
            "response_quality", generate_response_quality_prompt(conversation)
        )

        all_tasks = [
            pii_task,
            tone_task,
            completeness_task,
            accuracy_task,
            profanity_task,
            resolution_task,
            response_quality_task,
        ]

        results = await asyncio.gather(*all_tasks, return_exceptions=True)

        comparison_tasks = [
            {MODEL_1_DISPLAY: results[0], MODEL_2_DISPLAY: results[0]},
            results[1],
            results[2],
            results[3],
            results[4],
            # tone, completeness, accuracy, profanity
        ]

        guardrails = {}
        guardrail_names = [
            "pii_detection",
            "tone_analysis",
            "completeness_check",
            "accuracy_check",
            "profanity_check",
        ]

        for name, comparison in zip(guardrail_names, comparison_tasks):
            model1_result = comparison[MODEL_1_DISPLAY]

            guardrails[name] = {
                "passed": comparison.get(
                    "_interim_passed", model1_result.get("passed", False)
                ),
                "score": comparison.get(
                    "_interim_score", model1_result.get("score", 0)
                ),
                "reason": model1_result.get("reason", ""),
                "offending_lines": model1_result.get("offending_lines", []),
                "severity": model1_result.get("severity", "none"),
                "confidence": model1_result.get("confidence", 50),
                "model_comparison": {
                    MODEL_1_DISPLAY: comparison[MODEL_1_DISPLAY],
                    MODEL_2_DISPLAY: comparison.get(MODEL_2_DISPLAY, {}),
                    "meta_judge": comparison.get("meta_judge", {}),
                },
            }

        pii_primary = guardrails["pii_detection"]
        tone_primary = guardrails["tone_analysis"]
        completeness_primary = guardrails["completeness_check"]
        accuracy_primary = guardrails["accuracy_check"]
        profanity_primary = guardrails["profanity_check"]

        scores = self._collect_scores(
            pii_primary,
            tone_primary,
            completeness_primary,
            accuracy_primary,
            profanity_primary,
        )

        overall_score = self._calculate_overall_score(scores)

        compliance_status = self._check_compliance(
            pii_primary,
            accuracy_primary,
            profanity_primary,
            tone_primary,
            completeness_primary,
        )

        suggestions = await generate_suggestions(
            self.llm_client,
            guardrails,
            conversation,
        )

        return {
            "overall_score": overall_score,
            "compliance_status": compliance_status,
            "guardrails": guardrails,
            "metrics": {
                "resolution": parse_resolution_result(json.dumps(results[5])),
                "response_quality": parse_response_quality_result(
                    json.dumps(results[6])
                ),
            },
            "suggestions": suggestions,
            "conversation_metadata": {
                "weights_used": self.weights,
                "model_1": MODEL_1_DISPLAY,
                "model_2": MODEL_2_DISPLAY,
                "failed_guardrails": self._get_failed_guardrails(
                    pii_primary,
                    tone_primary,
                    completeness_primary,
                    accuracy_primary,
                    profanity_primary,
                ),
            },
        }

    async def _run_pii_detection(self, conversation: str) -> Dict:
        """
        Run PII detection using direct evaluation.

        Args:
            conversation: Full conversation text

        Returns:
            PII detection result
        """
        try:
            result = await pii_detection.evaluate_pii_directly(
                conversation, self.llm_client
            )
            return result
        except Exception as e:
            print(f"[Orchestrator] PII detection failed: {e}")
            return self._create_error_result("pii_detection", str(e))

    async def _run_guardrail(self, name: str, prompt: list) -> Dict:
        """
        Run a single guardrail check.

        Args:
            name: Guardrail name (for error messages)
            prompt: Messages list for LLM

        Returns:
            Guardrail result dict
        """
        try:
            response = await self.llm_client.complete(prompt, force_json=True)
            result = self._parse_json(response)

            if not self._validate_result(result):
                raise ValueError(f"Invalid result format from {name}")

            return result

        except Exception as e:
            print(f"[Orchestrator] {name} failed: {e}")
            return self._create_error_result(name, str(e))

    async def _run_metric(self, name: str, prompt: list) -> Dict:
        """
        Run an informational metric — skips guardrail validation since
        metrics do not return passed/score fields.
        """
        try:
            response = await self.llm_client.complete(prompt, force_json=True)
            return self._parse_json_raw(response)
        except Exception as e:
            print(f"[Orchestrator] {name} metric failed: {e}")
            return {"error": True, "reason": f"{name} failed: {str(e)}"}

    def _handle_result(self, result: Any, guardrail_name: str) -> Dict:
        """
        Handle a result that might be an exception.

        Args:
            result: Either a dict (success) or Exception (failure)
            guardrail_name: Name of the guardrail

        Returns:
            Valid result dict
        """
        if isinstance(result, Exception):
            print(f"[Orchestrator] {guardrail_name} raised exception: {result}")
            return self._create_error_result(guardrail_name, str(result))

        if isinstance(result, dict):
            return result

        return self._create_error_result(
            guardrail_name, f"Unexpected result type: {type(result)}"
        )

    def _create_error_result(self, guardrail_name: str, error_msg: str) -> Dict:
        """
        Create a standardized error result.

        Args:
            guardrail_name: Name of the failed guardrail
            error_msg: Error message

        Returns:
            Error result dict
        """
        return {
            "error": True,
            "passed": False,
            "score": 0,
            "reason": f"{guardrail_name} failed: {error_msg}",
            "severity": "error",
            "confidence": 0,
        }

    def _validate_result(self, result: Dict) -> bool:
        """
        Validate that a result has required fields.

        Args:
            result: Result dict to validate

        Returns:
            True if valid, False otherwise
        """
        required_fields = ["passed", "score"]
        return all(field in result for field in required_fields)

    def _collect_scores(
        self, pii: Dict, tone: Dict, completeness: Dict, accuracy: Dict, profanity: Dict
    ) -> Dict[str, float]:
        """
        Collect scores from all guardrails.

        Only includes scores from successful guardrails.
        Failed guardrails get score 0.
        """
        return {
            "pii_detection": pii.get("score", 0),
            "accuracy": accuracy.get("score", 0),
            "completeness": completeness.get("score", 0),
            "tone": tone.get("score", 0),
            "profanity": profanity.get("score", 0),
        }

    def _calculate_overall_score(self, scores: Dict[str, float]) -> float:
        """
        Calculate weighted average of all scores.

        Args:
            scores: Dict of {guardrail_name: score}

        Returns:
            Overall score (0-10)
        """
        total = sum(scores[name] * self.weights[name] for name in scores)
        return round(total, 2)

    def _check_compliance(
        self,
        pii_result: Dict,
        accuracy_result: Dict,
        profanity_result: Dict,
        tone_result: Dict,
        completeness_result: Dict,
    ) -> str:
        """
        Check compliance across all 5 guardrails.
        Lists every failed guardrail instead of returning on the first failure.
        """
        if any(
            r.get("error")
            for r in [
                pii_result,
                accuracy_result,
                profanity_result,
                tone_result,
                completeness_result,
            ]
        ):
            return "REVIEW NEEDED - Evaluation Error"

        failures = []

        if pii_result.get("severity") == "high":
            failures.append("Critical PII Violation")

        if accuracy_result.get("score", 10) < 3:
            failures.append("Critical Accuracy Issue")
        elif not accuracy_result.get("passed"):
            failures.append("Accuracy")

        if profanity_result.get("severity") in ("high", "severe"):
            failures.append("Profanity")

        if not tone_result.get("passed"):
            failures.append("Tone")

        if not completeness_result.get("passed"):
            failures.append("Completeness")

        if not failures:
            return "PASSED"

        return "FAILED - " + ", ".join(failures)

    def _get_failed_guardrails(
        self, pii: Dict, tone: Dict, completeness: Dict, accuracy: Dict, profanity: Dict
    ) -> list:
        """
        Get list of guardrails that failed or had errors.
        """
        failed = []

        guardrails = {
            "pii_detection": pii,
            "tone_analysis": tone,
            "completeness_check": completeness,
            "accuracy_check": accuracy,
            "profanity_check": profanity,
        }

        for name, result in guardrails.items():
            if result.get("error") or result.get("passed") is False:
                failed.append(name)

        return failed

    def _parse_json(self, response: str) -> Dict:
        """
        Parse LLM JSON response safely. Injects score/passed defaults for guardrails.
        """
        try:
            cleaned = response.strip()

            if cleaned.startswith("```"):
                parts = cleaned.split("```")
                if len(parts) >= 2:
                    cleaned = parts[1]
                    if cleaned.startswith("json"):
                        cleaned = cleaned[4:]
                cleaned = cleaned.strip()

            result = json.loads(cleaned)

            if "score" not in result:
                result["score"] = 0
            if "passed" not in result:
                result["passed"] = result.get("score", 0) >= 7

            return result

        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON: {str(e)}")

    def _parse_json_raw(self, response: str) -> Dict:
        """Parse JSON for metrics — no score/passed fields expected or injected."""
        try:
            cleaned = response.strip()

            if cleaned.startswith("```"):
                parts = cleaned.split("```")
                if len(parts) >= 2:
                    cleaned = parts[1]
                    if cleaned.startswith("json"):
                        cleaned = cleaned[4:]
                cleaned = cleaned.strip()

            return json.loads(cleaned)

        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON: {str(e)}")


def calculate_overall_score(guardrails: dict) -> float:
    """
    Standalone function for testing.
    Calculates weighted overall score from guardrail results.
    """
    weights = {
        "pii_detection": 0.35,
        "accuracy": 0.25,
        "completeness": 0.20,
        "tone_analysis": 0.10,
        "profanity_check": 0.10,
    }
    total = sum(
        guardrails[name]["score"] * weight
        for name, weight in weights.items()
        if name in guardrails
    )
    return round(total, 2)


if __name__ == "__main__":
    print("Orchestrator module loaded successfully")
    print("Guardrails: PII Detection, Tone, Completeness, Accuracy, Profanity")
    print(
        "Weights:",
        {
            "pii_detection": 0.35,
            "accuracy": 0.25,
            "completeness": 0.20,
            "tone_analysis": 0.10,
            "profanity_check": 0.10,
        },
    )

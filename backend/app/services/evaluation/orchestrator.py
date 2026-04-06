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
    brand_voice_check,
    customer_context,
)
from app.services.evaluation.guardrails.customer_context import (
    generate_customer_context_prompt,
    parse_customer_context_result,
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
from app.services.evaluation.weights import get_weights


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
    - Completeness (15%)
    - Tone (10%)
    - Profanity (5%)
    - Brand Voice (10%)

    Metrics (informational only, do not affect overall_score or compliance_status):
    - Resolution Estimator
    """

    def __init__(self, llm_client: LLMClient = None):

        if llm_client is None:
            llm_client = LLMClient(model="gpt-4o-mini")

        self.llm_client = llm_client
        self.llm_client_2 = LLMClient(model="claude-sonnet-4-5")
        self.weights = get_weights()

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
        Evaluate a conversation with all 6 guardrails.

        Args:
            conversation: Full conversation text

        Returns:
            Complete evaluation results
        """
        pii_task = self._evaluate_guardrail_both_models(
            "pii_detection",
            pii_detection.generate_pii_prompt(conversation)
        )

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

        brand_voice_task = self._evaluate_guardrail_both_models(
            "brand_voice_check", brand_voice_check.generate_brand_voice_prompt(conversation)
        )

        resolution_task = self._run_metric(
            "resolution", generate_resolution_prompt(conversation)
        )

        response_quality_task = self._run_metric(
            "response_quality", generate_response_quality_prompt(conversation)
        )

        customer_context_task = self._run_metric(
            "customer_context",
            generate_customer_context_prompt(conversation),
        )

        all_tasks = [
            pii_task,           # 0
            tone_task,          # 1
            completeness_task,  # 2
            accuracy_task,      # 3
            profanity_task,     # 4
            brand_voice_task,   # 5
            resolution_task,    # 6
            response_quality_task,  # 7
            customer_context_task,  # 8
        ]

        results = await asyncio.gather(*all_tasks, return_exceptions=True)

        def _safe_result(result, name: str) -> dict:
            if isinstance(result, Exception):
                import logging
                logging.getLogger(__name__).error(
                    f"[Orchestrator] {name} raised an exception: {result}"
                )
                return self._create_error_result(name, str(result))
            if isinstance(result, dict):
                return result
            return self._create_error_result(name, f"Unexpected result type: {type(result)}")

        # results indices:
        # 0=pii, 1=tone, 2=completeness, 3=accuracy, 4=profanity,
        # 5=brand_voice, 6=resolution, 7=response_quality, 8=customer_context
        safe_pii          = _safe_result(results[0], "pii_detection")
        safe_tone         = _safe_result(results[1], "tone_analysis")
        safe_complete     = _safe_result(results[2], "completeness")
        safe_accuracy     = _safe_result(results[3], "accuracy")
        safe_profanity    = _safe_result(results[4], "profanity_check")
        safe_brand_voice  = _safe_result(results[5], "brand_voice_check")
        safe_resolution   = _safe_result(results[6], "resolution")
        safe_quality      = _safe_result(results[7], "response_quality")
        safe_customer_ctx = _safe_result(results[8], "customer_context")

        comparison_tasks = [
            safe_pii,
            safe_tone,
            safe_complete,
            safe_accuracy,
            safe_profanity,
            safe_brand_voice,
        ]

        guardrails = {}
        guardrail_names = [
            "pii_detection",
            "tone_analysis",
            "completeness_check",
            "accuracy_check",
            "profanity_check",
            "brand_voice_check",
        ]

        for name, comparison in zip(guardrail_names, comparison_tasks):
            if MODEL_1_DISPLAY in comparison:
                model1_result = comparison[MODEL_1_DISPLAY]
            else:
                model1_result = comparison

            raw_offending = model1_result.get("offending_lines", [])
            line_violations = []
            offending_lines_flat = []
            for entry in raw_offending:
                if isinstance(entry, dict):
                    line_violations.append({
                        "line_text": entry.get("line_text", ""),
                        "violation_description": entry.get("violation_description", "")
                    })
                    offending_lines_flat.append(entry.get("line_text", ""))
                else:
                    offending_lines_flat.append(str(entry))

            if not line_violations:
                line_violations = model1_result.get("line_violations", [])

            guardrails[name] = {
                "passed": comparison.get(
                    "_interim_passed", model1_result.get("passed", False)
                ),
                "score": comparison.get(
                    "_interim_score", model1_result.get("score", 0)
                ),
                "reason": model1_result.get("reason", ""),
                "offending_lines": offending_lines_flat,
                "line_violations": line_violations,
                "severity": model1_result.get("severity", "none"),
                "confidence": model1_result.get("confidence", 50),
                "model_comparison": {
                    MODEL_1_DISPLAY: comparison.get(MODEL_1_DISPLAY, model1_result),
                    MODEL_2_DISPLAY: comparison.get(MODEL_2_DISPLAY, {}),
                    "meta_judge": comparison.get("meta_judge", {}),
                },
            }

        pii_primary         = guardrails["pii_detection"]
        tone_primary        = guardrails["tone_analysis"]
        completeness_primary = guardrails["completeness_check"]
        accuracy_primary    = guardrails["accuracy_check"]
        profanity_primary   = guardrails["profanity_check"]
        brand_voice_primary = guardrails["brand_voice_check"]

        scores = self._collect_scores(
            pii_primary,
            tone_primary,
            completeness_primary,
            accuracy_primary,
            profanity_primary,
            brand_voice_primary,
        )

        overall_score = self._calculate_overall_score(scores)

        compliance_status = self._check_compliance(
            pii_primary,
            accuracy_primary,
            profanity_primary,
            brand_voice_primary,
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
                "resolution": parse_resolution_result(json.dumps(safe_resolution)),
                "response_quality": parse_response_quality_result(json.dumps(safe_quality)),
            },
            "customer_context": parse_customer_context_result(
                json.dumps(safe_customer_ctx)
            ),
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
                    brand_voice_primary,
                ),
            },
        }

    async def _run_pii_detection(self, conversation: str) -> Dict:
        try:
            result = await pii_detection.evaluate_pii_directly(
                conversation, self.llm_client
            )
            return result
        except Exception as e:
            print(f"[Orchestrator] PII detection failed: {e}")
            return self._create_error_result("pii_detection", str(e))

    async def _run_guardrail(self, name: str, prompt: list) -> Dict:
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
        if isinstance(result, Exception):
            print(f"[Orchestrator] {guardrail_name} raised exception: {result}")
            return self._create_error_result(guardrail_name, str(result))

        if isinstance(result, dict):
            return result

        return self._create_error_result(
            guardrail_name, f"Unexpected result type: {type(result)}"
        )

    def _create_error_result(self, guardrail_name: str, error_msg: str) -> Dict:
        return {
            "error": True,
            "passed": False,
            "score": 0,
            "reason": f"{guardrail_name} failed: {error_msg}",
            "severity": "error",
            "confidence": 0,
        }

    def _validate_result(self, result: Dict) -> bool:
        required_fields = ["passed", "score"]
        return all(field in result for field in required_fields)

    def _collect_scores(self, pii, tone, completeness, accuracy, profanity, brand_voice):
        return {
            "pii_detection":     pii.get("score", 0),
            "accuracy":          accuracy.get("score", 0),
            "completeness":      completeness.get("score", 0),
            "tone_analysis":     tone.get("score", 0),
            "profanity_check":   profanity.get("score", 0),
            "brand_voice_check": brand_voice.get("score", 0),
        }

    def _calculate_overall_score(self, scores: Dict[str, float]) -> float:
        """
        Weighted sum across active guardrails only.
        Guardrails whose weight is 0.0 (or absent — because resolve_weights
        drops them) are silently skipped, so they cannot dilute the score.
        """
        total = 0.0
        for name, score in scores.items():
            weight = self.weights.get(name, 0.0)
            if weight == 0.0:
                continue  # guardrail disabled via "none" tier — exclude from score
            total += score * weight
        return round(total, 2)

    def _check_compliance(
        self,
        pii_result: Dict,
        accuracy_result: Dict,
        profanity_result: Dict,
        brand_voice_result: Dict,
        tone_result: Dict,
        completeness_result: Dict,
    ) -> str:
        """
        Check compliance across all 6 guardrails.
        Guardrails whose weight is 0.0 are skipped entirely — a disabled
        guardrail cannot cause a FAILED compliance status.
        Lists every failed guardrail instead of returning on the first failure.
        """
        # Map from result object → internal weight key
        guardrail_map = {
            "pii_detection":     pii_result,
            "accuracy":          accuracy_result,
            "profanity_check":   profanity_result,
            "brand_voice_check": brand_voice_result,
            "tone_analysis":     tone_result,
            "completeness":      completeness_result,
        }

        # Skip error check for zero-weight guardrails too
        active_results = [
            r for key, r in guardrail_map.items()
            if self.weights.get(key, 0.0) > 0.0
        ]

        if any(r.get("error") for r in active_results):
            return "REVIEW NEEDED - Evaluation Error"

        failures = []

        if self.weights.get("pii_detection", 0.0) > 0.0:
            if pii_result.get("severity") == "high":
                failures.append("Critical PII Violation")

        if self.weights.get("accuracy", 0.0) > 0.0:
            if accuracy_result.get("score", 10) < 3:
                failures.append("Critical Accuracy Issue")
            elif not accuracy_result.get("passed"):
                failures.append("Accuracy")

        if self.weights.get("profanity_check", 0.0) > 0.0:
            if profanity_result.get("severity") in ("high", "severe"):
                failures.append("Profanity")

        if self.weights.get("brand_voice_check", 0.0) > 0.0:
            if not brand_voice_result.get("passed"):
                failures.append("Brand Voice")

        if self.weights.get("tone_analysis", 0.0) > 0.0:
            if not tone_result.get("passed"):
                failures.append("Tone")

        if self.weights.get("completeness", 0.0) > 0.0:
            if not completeness_result.get("passed"):
                failures.append("Completeness")

        if not failures:
            return "PASSED"

        return "FAILED - " + ", ".join(failures)

    def _get_failed_guardrails(
        self, pii: Dict, tone: Dict, completeness: Dict, accuracy: Dict, profanity: Dict, brand_voice: Dict
    ) -> list:
        failed = []

        guardrails = {
            "pii_detection":     pii,
            "tone_analysis":     tone,
            "completeness_check": completeness,
            "accuracy_check":    accuracy,
            "profanity_check":   profanity,
            "brand_voice_check": brand_voice,
        }

        for name, result in guardrails.items():
            if result.get("error") or result.get("passed") is False:
                failed.append(name)

        return failed

    def _parse_json(self, response: str) -> Dict:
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
        "pii_detection":     0.35,
        "accuracy":          0.25,
        "completeness":      0.10,
        "tone_analysis":     0.10,
        "profanity_check":   0.05,
        "brand_voice_check": 0.15,
    }
    total = sum(
        guardrails[name]["score"] * weight
        for name, weight in weights.items()
        if name in guardrails
    )
    return round(total, 2)


if __name__ == "__main__":
    print("Orchestrator module loaded successfully")
    print("Guardrails: PII Detection, Tone, Completeness, Accuracy, Profanity, Brand Voice")
    print("Weights: ", get_weights())
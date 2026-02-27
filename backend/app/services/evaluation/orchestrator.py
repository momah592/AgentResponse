# backend/app/services/evaluation/orchestrator.py

import asyncio
import json
from typing import Dict, Any
from app.services.llm.llm_client import LLMClient
from app.services.evaluation.guardrails import (
    pii_detection,      
    tone_analysis,      
    completeness_check, 
    accuracy_check,
    profanity_check     # ← NEW
)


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
    - Profanity (10%) ← NEW
    """
    
    def __init__(self, llm_client: LLMClient):
        """
        Initialize orchestrator.
        
        Args:
            llm_client: LLM client for making API calls
        """
        self.llm = llm_client
        
        # Weights for final score (now includes profanity)
        self.weights = {
            "pii_detection": 0.35,
            "accuracy": 0.25,         # Reduced from 0.30
            "completeness": 0.20,
            "tone": 0.10,             # Reduced from 0.15
            "profanity": 0.10         # NEW
        }
    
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
        
        # Other guardrails use LLM prompts
        guardrail_tasks = [
            self._run_guardrail(
                "tone_analysis",
                tone_analysis.generate_tone_prompt(conversation)
            ),
            self._run_guardrail(
                "completeness_check",
                completeness_check.generate_completeness_prompt(conversation)
            ),
            self._run_guardrail(
                "accuracy_check",
                accuracy_check.generate_accuracy_prompt(conversation)
            ),
            self._run_guardrail(
                "profanity_check",
                profanity_check.generate_profanity_prompt(conversation)
            )
        ]
        
        # Wait for all guardrails (continue even if some fail)
        all_tasks = [pii_task] + guardrail_tasks
        results = await asyncio.gather(*all_tasks, return_exceptions=True)
        
        # Unpack results (handle any exceptions)
        pii = self._handle_result(results[0], "pii_detection")
        tone = self._handle_result(results[1], "tone_analysis")
        completeness = self._handle_result(results[2], "completeness_check")
        accuracy = self._handle_result(results[3], "accuracy_check")
        profanity = self._handle_result(results[4], "profanity_check")  # ← NEW
        
        # Calculate overall score (only from successful guardrails)
        scores = self._collect_scores(pii, tone, completeness, accuracy, profanity)
        overall_score = self._calculate_overall_score(scores)
        
        # Check compliance (now includes profanity)
        compliance_status = self._check_compliance(pii, accuracy, profanity)
        
        return {
            "overall_score": overall_score,
            "compliance_status": compliance_status,
            "guardrails": {
                "pii_detection": pii,
                "tone_analysis": tone,
                "completeness": completeness,
                "accuracy": accuracy,
                "profanity_check": profanity  # ← NEW
            },
            "conversation_metadata": {
                "weights_used": self.weights,
                "model": self.llm.model,
                "failed_guardrails": self._get_failed_guardrails(
                    pii, tone, completeness, accuracy, profanity
                )
            }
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
            result = await pii_detection.evaluate_pii_directly(conversation, self.llm)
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
            response = await self.llm.complete(prompt, force_json=True)
            result = self._parse_json(response)
            
            # Validate result has required fields
            if not self._validate_result(result):
                raise ValueError(f"Invalid result format from {name}")
            
            return result
            
        except Exception as e:
            print(f"[Orchestrator] {name} failed: {e}")
            return self._create_error_result(name, str(e))
    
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
        
        # Unexpected type
        return self._create_error_result(
            guardrail_name, 
            f"Unexpected result type: {type(result)}"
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
            "severity": "error"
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
    
    def _collect_scores(self, pii: Dict, tone: Dict, 
                       completeness: Dict, accuracy: Dict,
                       profanity: Dict) -> Dict[str, float]:  # ← Added profanity
        """
        Collect scores from all guardrails.
        
        Only includes scores from successful guardrails.
        Failed guardrails get score 0.
        
        Args:
            pii, tone, completeness, accuracy, profanity: Guardrail results
            
        Returns:
            Dict of scores
        """
        return {
            "pii_detection": pii.get("score", 0),
            "accuracy": accuracy.get("score", 0),
            "completeness": completeness.get("score", 0),
            "tone": tone.get("score", 0),
            "profanity": profanity.get("score", 0)  # ← NEW
        }
    
    def _calculate_overall_score(self, scores: Dict[str, float]) -> float:
        """
        Calculate weighted average of all scores.
        
        Args:
            scores: Dict of {guardrail_name: score}
            
        Returns:
            Overall score (0-10)
        """
        total = sum(
            scores[name] * self.weights[name]
            for name in scores
        )
        return round(total, 2)
    
    def _check_compliance(self, pii_result: Dict, accuracy_result: Dict,
                         profanity_result: Dict) -> str:  # ← Added profanity
        """
        Check if conversation passes compliance.
        
        Args:
            pii_result: PII guardrail result
            accuracy_result: Accuracy guardrail result
            profanity_result: Profanity guardrail result
            
        Returns:
            Compliance status string
        """
        # If any critical guardrail had an error, require review
        if (pii_result.get("error") or 
            accuracy_result.get("error") or
            profanity_result.get("error")):
            return "REVIEW NEEDED - Evaluation Error"
        
        # Critical PII violation = automatic fail
        if pii_result.get("severity") == "high":
            return "FAILED - Critical PII Violation"
        
        # Critical accuracy issue = automatic fail
        if accuracy_result.get("score", 10) < 3:
            return "FAILED - Critical Accuracy Issue"
        
        # Agent profanity = automatic fail (customer profanity is noted but doesn't auto-fail)
        if profanity_result.get("severity") == "high" and profanity_result.get("speaker") == "agent":
            return "FAILED - Agent Used Profanity"
        
        # Severe profanity from customer = review (but not auto-fail)
        if profanity_result.get("severity") == "severe":
            return "REVIEW NEEDED - Severe Profanity Detected"
        
        # All critical guardrails passed
        if (pii_result.get("passed") and 
            accuracy_result.get("passed") and
            profanity_result.get("passed")):
            return "PASSED"
        
        return "REVIEW NEEDED"
    
    def _get_failed_guardrails(self, pii: Dict, tone: Dict,
                               completeness: Dict, accuracy: Dict,
                               profanity: Dict) -> list:  # ← Added profanity
        """
        Get list of guardrails that had errors.
        
        Args:
            pii, tone, completeness, accuracy, profanity: Guardrail results
            
        Returns:
            List of failed guardrail names
        """
        failed = []
        
        guardrails = {
            "pii_detection": pii,
            "tone_analysis": tone,
            "completeness": completeness,
            "accuracy": accuracy,
            "profanity_check": profanity  # ← NEW
        }
        
        for name, result in guardrails.items():
            if result.get("error"):
                failed.append(name)
        
        return failed
    
    def _parse_json(self, response: str) -> Dict:
        """
        Parse LLM JSON response safely.
        
        Args:
            response: JSON string from LLM
            
        Returns:
            Parsed dict
            
        Raises:
            ValueError: If JSON is invalid
        """
        try:
            # Clean response
            cleaned = response.strip()
            
            # Remove markdown code blocks if present
            if cleaned.startswith("```"):
                parts = cleaned.split("```")
                if len(parts) >= 2:
                    cleaned = parts[1]
                    if cleaned.startswith("json"):
                        cleaned = cleaned[4:]
                cleaned = cleaned.strip()
            
            # Parse JSON
            result = json.loads(cleaned)
            
            # Ensure required fields exist
            if "score" not in result:
                result["score"] = 0
            if "passed" not in result:
                result["passed"] = result.get("score", 0) >= 7
            
            return result
            
        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON: {str(e)}")


# Example usage
if __name__ == "__main__":
    print("Orchestrator module loaded successfully")
    print("Guardrails: PII Detection, Tone, Completeness, Accuracy, Profanity")
    print("Weights:", {
        "pii_detection": 0.25,
        "accuracy": 0.25,
        "completeness": 0.20,
        "tone": 0.20,
        "profanity": 0.10
    })
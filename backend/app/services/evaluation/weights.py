from typing import Dict

# Default weights — keys must exactly match what _collect_scores returns in orchestrator.py:
# "pii_detection", "accuracy", "completeness", "tone_analysis", "profanity_check", "brand_voice_check"
_DEFAULT_WEIGHTS: Dict[str, float] = {
    "pii_detection":     0.35,
    "accuracy":          0.25,
    "completeness":      0.10,
    "tone_analysis":     0.10,
    "profanity_check":   0.05,
    "brand_voice_check": 0.15,
}

_active_weights: Dict[str, float] = _DEFAULT_WEIGHTS.copy()


def get_weights() -> Dict[str, float]:
    """Return the current active weights."""
    return _active_weights.copy()


def set_weights(weights: Dict[str, float]) -> None:
    """
    Update the active weights.
    Caller must validate that weights sum to 1.0 before calling this.
    """
    global _active_weights
    _active_weights = weights.copy()


def validate_weights(weights: Dict[str, float]) -> bool:
    """Return True if weights sum to approximately 1.0."""
    return abs(sum(weights.values()) - 1.0) < 0.01
from typing import Dict


TIER_WEIGHTS: Dict[str, float] = {
    "none":      0.00,
    "low":       0.05,
    "medium":    0.15,
    "high":      0.25,
    "very_high": 0.35,
}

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

def resolve_weights(raw: Dict[str, float | str]) -> Dict[str, float]:

    resolved: Dict[str, float] = {}
 
    for key, value in raw.items():
        if isinstance(value, str):
            tier = value.lower()
            if tier not in TIER_WEIGHTS:
                raise ValueError(
                    f"Unknown tier label '{value}' for '{key}'. "
                    f"Valid tiers: {list(TIER_WEIGHTS.keys())}"
                )
            resolved[key] = TIER_WEIGHTS[tier]
        else:
            resolved[key] = float(value)
 
    # Drop zero-weight guardrails entirely
    if not any(v > 0.0 for v in resolved.values()):
        raise ValueError("At least one guardrail must have a non-zero weight.")

    # Normalise non-zero weights so they sum to 1.0, preserve zeros
    total = sum(v for v in resolved.values() if v > 0.0)
    normalised = {k: round(v / total, 6) if v > 0.0 else 0.0 for k, v in resolved.items()}

    return normalised
 
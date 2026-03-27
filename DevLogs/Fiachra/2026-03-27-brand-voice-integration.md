Dev Log — 27 March 2026
Branch: feature/brand-voice-guardrail
Status: Complete — brand voice fully integrated, evaluation report hotfixed

Summary
Completed full integration of the brand voice guardrail across backend and frontend. Discovered and resolved an unresolved merge conflict in orchestrator.py that was causing every guardrail to fail at runtime, producing a completely broken evaluation report (all scores 0, all cards erroring). Fixed a chain of related bugs uncovered in the process.

Major Changes

1. Merge Conflict Resolution — orchestrator.py
backend/app/services/evaluation/orchestrator.py
Two unresolved conflict blocks were present in the file and had been committed without resolution.
Conflict 1 — imports (lines ~13–21):
HEAD had brand_voice_check; the incoming branch had customer_context with its named function imports. Both were needed. The raw conflict markers caused a stray ) to be emitted mid-import, closing the guardrails import group before meta_judge could be imported.
Conflict 2 — results unpacking (lines ~196–217):
HEAD indexed brand voice at position 5 with resolution/quality at 6–7. The branch dropped brand voice and shifted customer context to index 7. The correct resolution has 9 tasks total:
0=pii, 1=tone, 2=completeness, 3=accuracy, 4=profanity,
5=brand_voice, 6=resolution, 7=response_quality, 8=customer_context
Resolution: Both conflict blocks removed. All imports retained. Task list and index comments corrected.

2. Evaluation Report Fully Broken — Root Cause & Fix
backend/app/services/evaluation/orchestrator.py
Symptom: Every guardrail card on the evaluation report showed score 0 with the error name 'generate_meta_judge_prompt' is not defined.
Root cause: The unresolved conflict markers in the import block caused Python's parser to close the guardrails import group early with a stray ). The from app.services.evaluation.meta_judge import statement that followed never executed. At runtime, every call to _evaluate_guardrail_both_models threw a NameError, which asyncio.gather caught as exceptions and _safe_result converted silently into zero-score error dicts.
Fix: Resolving the conflict markers (change 1 above) restores the meta judge import and fixes all guardrail evaluation.

3. Compliance Check Logic Bug
backend/app/services/evaluation/orchestrator.py
Brand voice compliance check was inverted — it was appending a failure when severity was not high, meaning it failed on every passing evaluation and passed on severe violations.
python# Before (wrong)
if not brand_voice_result.get("severity") == "high":
    failures.append("Brand Voice")

# After (correct)
if not brand_voice_result.get("passed"):
    failures.append("Brand Voice")

4. Weights Missing Brand Voice
backend/app/services/evaluation/weights.py
brand_voice_check was absent from _DEFAULT_WEIGHTS. The weights summed to 1.0 without it, meaning _calculate_overall_score would silently skip brand voice's contribution via the if name in self.weights guard, producing incorrect overall scores.
Rebalanced weights to accommodate brand voice at 15%:
python_DEFAULT_WEIGHTS = {
    "pii_detection":     0.35,
    "accuracy":          0.25,
    "completeness":      0.10,   # was 0.20
    "tone_analysis":     0.10,
    "profanity_check":   0.05,   # was 0.10
    "brand_voice_check": 0.15,   # new
}
# sum = 1.0 ✓

5. Brand Voice Parse Result Missing Fields
backend/app/services/evaluation/guardrails/brand_voice_check.py
parse_brand_voice_result was missing line_violations and confidence from both its success and error return dicts. The orchestrator's violation extraction loop reads line_violations directly from each guardrail result — without it, no line violations would ever appear in the transcript viewer for brand voice failures. Confidence was missing, so the guardrail card would show no confidence bar.
Added to success return:
python"line_violations": line_violations,
"confidence": int(data.get("confidence", 50)),
Added to error return:
python"line_violations": [],
"confidence": 0,

6. Frontend Key Name Mismatches
frontend/src/components/EvaluationReport.tsx
frontend/src/components/GuardrailCard.tsx
frontend/src/components/Configuration/WeightsConfigPanel.tsx
The backend sends guardrail results under keys completeness_check, accuracy_check, and brand_voice_check. The frontend was using completeness, accuracy, and brand_voice throughout. Because EvaluationReport.tsx filters GUARDRAIL_ORDER with key in data.guardrails, mismatched keys caused those cards to be silently dropped from the render rather than erroring visibly.
EvaluationReport.tsx — GUARDRAIL_ORDER:
typescript// Before
'completeness', 'accuracy', 'brand_voice'

// After
'completeness_check', 'accuracy_check', 'brand_voice_check'
GuardrailCard.tsx — DISPLAY_NAMES:
typescript// Before
completeness: 'Completeness',
accuracy: 'Accuracy',
brand_voice: 'Brand Voice & Compliance',

// After
completeness_check: 'Completeness',
accuracy_check: 'Accuracy',
brand_voice_check: 'Brand Voice & Compliance',
```

**WeightsConfigPanel.tsx — `GUARDRAIL_LABELS`, `GUARDRAIL_DESCRIPTIONS`, `DEFAULT_WEIGHTS`:**

Added `brand_voice_check` to all three objects. `DEFAULT_WEIGHTS` rebalanced to total 100 (matching backend rebalance above).

---

### 7. Alembic — No Migration Required

Confirmed no new migration needed for brand voice. The `guardrail_results` table stores `guardrail_name` as a free-form `VARCHAR(100)` — brand voice rows insert as `brand_voice_check` with no schema change needed.

---

## Key Issues Resolved

### Unresolved Conflict Markers Committed to Branch
**Problem:** `orchestrator.py` was merged with raw `<<<<<<<`/`=======`/`>>>>>>>` markers left in place and committed. Python parsed the file but emitted a stray `)` that broke the import chain for `meta_judge`.
**Solution:** Both conflict blocks resolved with correct merged content.
**Impact:** Every guardrail was failing at runtime. Resolving this unblocked the entire evaluation pipeline.

### Silent Card Drop in Evaluation Report
**Problem:** `GUARDRAIL_ORDER` key names didn't match backend response keys. The `.filter(key => key in data.guardrails)` pattern swallowed mismatches without any visible error.
**Solution:** Keys corrected to `completeness_check`, `accuracy_check`, `brand_voice_check` across all three frontend files.
**Impact:** Completeness, accuracy, and brand voice cards were not rendering at all.

### Brand Voice Never Contributed to Overall Score
**Problem:** `brand_voice_check` absent from `weights.py`; `_calculate_overall_score` skips keys not in weights.
**Solution:** Added with 15% weight, rebalanced others.
**Impact:** Overall score was calculated from only 5 guardrails silently.

---

## Files Modified

### Backend
```
app/services/evaluation/orchestrator.py       - Resolved conflict, fixed compliance logic
app/services/evaluation/weights.py            - Added brand_voice_check, rebalanced
app/services/evaluation/guardrails/brand_voice_check.py  - Added line_violations, confidence to parse result
```

### Frontend
```
src/components/EvaluationReport.tsx           - Fixed GUARDRAIL_ORDER keys
src/components/GuardrailCard.tsx              - Fixed DISPLAY_NAMES keys
src/components/Configuration/WeightsConfigPanel.tsx  - Added brand_voice_check to labels, descriptions, weights

Current System Status
Guardrail Implementation Status

PII Detection: Fully functional
Tone Analysis: Fully functional
Completeness Check: Fully functional
Accuracy Check: Fully functional
Profanity Check: Fully functional
Brand Voice Check: Fully functional ← new
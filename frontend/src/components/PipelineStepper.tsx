import React from 'react';

/* ------------------------------------------------------------------ */
/*  Step definitions                                                   */
/* ------------------------------------------------------------------ */

const MAIN_STEPS = [
  { id: 'upload',     label: 'Uploading audio file' },
  { id: 'transcribe', label: 'Transcribing with Whisper' },
  { id: 'annotate',   label: 'Identifying speakers' },
  { id: 'guardrails', label: 'Evaluating guardrails' },
  { id: 'scoring',    label: 'Calculating final score' },
];

const GUARDRAIL_CHIPS = [
  { id: 'pii',          label: 'PII' },
  { id: 'tone',         label: 'Tone' },
  { id: 'accuracy',     label: 'Accuracy' },
  { id: 'completeness', label: 'Completeness' },
  { id: 'profanity',    label: 'Profanity' },
  { id: 'brand_voice',  label: 'Brand Voice' },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Derive the currently-active main step from the set of completed WS events. */
function getCurrentStep(completed: string[]): string {
  if (!completed.includes('upload'))     return 'upload';
  if (!completed.includes('transcribe')) return 'transcribe';
  if (!completed.includes('annotate'))   return 'annotate';
  if (!completed.includes('scoring'))    return 'guardrails';
  return 'done';
}

/** Is a given main step finished? */
function isStepDone(stepId: string, completed: string[]): boolean {
  // Both guardrails and scoring resolve together when the scoring event arrives
  if (stepId === 'guardrails' || stepId === 'scoring') {
    return completed.includes('scoring');
  }
  return completed.includes(stepId);
}

/* ------------------------------------------------------------------ */
/*  Reusable icons                                                     */
/* ------------------------------------------------------------------ */

const CheckIcon = () => (
  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

const SpinnerIcon = ({ className = 'w-3 h-3' }: { className?: string }) => (
  <svg className={`${className} text-white animate-spin`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Guardrail chip                                                     */
/* ------------------------------------------------------------------ */

const GuardrailChip: React.FC<{ label: string; isDone: boolean }> = ({ label, isDone }) => (
  <div
    className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-500 ${
      isDone
        ? 'bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/50'
        : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 shadow-sm'
    }`}
  >
    <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
      isDone ? 'bg-green-500' : 'bg-blue-500 dark:bg-blue-400'
    }`}>
      {isDone ? <CheckIcon /> : <SpinnerIcon />}
    </div>

    <span className={`text-sm font-medium transition-colors duration-300 ${
      isDone ? 'text-green-700 dark:text-green-400' : 'text-blue-700 dark:text-blue-300'
    }`}>
      {label}
    </span>

    {isDone ? (
      <span className="ml-auto text-xs text-green-600 dark:text-green-400 font-semibold">Done</span>
    ) : (
      <span className="ml-auto text-xs text-blue-500 dark:text-blue-300 font-semibold animate-pulse">Running…</span>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

interface PipelineStepperProps {
  completedSteps: string[];
}

const PipelineStepper: React.FC<PipelineStepperProps> = ({ completedSteps }) => {
  const currentStep = getCurrentStep(completedSteps);
  const guardrailsDone = completedSteps.includes('scoring');

  return (
    <div className="max-w-2xl mx-auto px-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-10 border border-gray-100 dark:border-gray-700">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-900/30 mb-4">
            {currentStep === 'done' ? (
              <svg className="w-7 h-7 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-7 h-7 text-blue-600 dark:text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            )}
          </div>
          <h2 className="text-xl font-bold text-gray-800">
            {currentStep === 'done' ? 'Evaluation Complete' : 'Evaluating Conversation'}
          </h2>
          <p className="text-sm text-gray-400 mt-1">This usually takes 20–30 seconds</p>
        </div>

        {/* Steps */}
        <div className="space-y-3">
          {MAIN_STEPS.map((step) => {
            const isDone    = isStepDone(step.id, completedSteps);
            const isActive  = currentStep === step.id && !isDone;
            const isPending = !isDone && !isActive;

            return (
              <div key={step.id}>
                {/* Step row */}
                <div
                  className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-500 ${
                    isDone    ? 'bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/50' :
                    isActive  ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 shadow-sm' :
                    isPending ? 'bg-gray-50 dark:bg-gray-700/30 border border-transparent opacity-40' : ''
                  }`}
                >
                  {/* Status icon */}
                  <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isDone   ? 'bg-green-500' :
                    isActive ? 'bg-blue-500 dark:bg-blue-400' :
                               'bg-gray-300 dark:bg-gray-600'
                  }`}>
                    {isDone ? <CheckIcon /> : isActive ? <SpinnerIcon /> : (
                      <span className="w-2 h-2 rounded-full bg-gray-400" />
                    )}
                  </div>

                  {/* Label */}
                  <span className={`text-sm font-medium transition-colors duration-300 ${
                    isDone   ? 'text-green-700 dark:text-green-400' :
                    isActive ? 'text-blue-700 dark:text-blue-300' :
                               'text-gray-400 dark:text-gray-500'
                  }`}>
                    {step.label}
                  </span>

                  {/* Status tag */}
                  {isDone && (
                    <span className="ml-auto text-xs text-green-600 font-semibold">Done</span>
                  )}
                  {isActive && (
                    <span className="ml-auto text-xs text-blue-500 dark:text-blue-300 font-semibold animate-pulse">Running…</span>
                  )}
                </div>

                {/* Guardrail grid — visible when guardrails step is active or done */}
                {step.id === 'guardrails' && (isActive || isDone) && (
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    {GUARDRAIL_CHIPS.map((chip) => (
                      <GuardrailChip
                        key={chip.id}
                        label={chip.label}
                        isDone={guardrailsDone}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};

export default PipelineStepper;
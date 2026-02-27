import React, { useState, useEffect } from 'react';

const PIPELINE_STEPS = [
  { id: 'upload',       label: 'Uploading audio file',      duration: 1500,  final: false },
  { id: 'transcribe',   label: 'Transcribing with Whisper', duration: 10000, final: false },
  { id: 'annotate',     label: 'Identifying speakers',      duration: 2500,  final: false },
  { id: 'pii',          label: 'Detecting PII',             duration: 2500,  final: false },
  { id: 'tone',         label: 'Analysing tone',            duration: 2500,  final: false },
  { id: 'completeness', label: 'Checking completeness',     duration: 2500,  final: false },
  { id: 'accuracy',     label: 'Verifying accuracy',        duration: 2500,  final: false },
  { id: 'scoring',      label: 'Calculating final score',   duration: 99999, final: true  },
];

const PipelineStepper: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  useEffect(() => {
    let cumulativeDelay = 0;

    PIPELINE_STEPS.forEach((step, index) => {
      cumulativeDelay += step.duration;

      // Final step stays as active (spinning) forever — real results will replace the stepper
      if (step.final) return;

      setTimeout(() => {
        setCompletedSteps(prev => [...prev, index]);
        if (index + 1 < PIPELINE_STEPS.length) {
          setCurrentStep(index + 1);
        }
      }, cumulativeDelay);
    });
  }, []);

  return (
    <div className="max-w-2xl mx-auto px-4">
      <div className="bg-white rounded-2xl shadow-xl p-10 border border-gray-100">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 mb-4">
            <svg className="w-7 h-7 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800">Evaluating Conversation</h2>
          <p className="text-sm text-gray-400 mt-1">This usually takes 20–30 seconds</p>
        </div>

        {/* Steps */}
        <div className="space-y-3">
          {PIPELINE_STEPS.map((step, index) => {
            const isDone    = completedSteps.includes(index);
            const isActive  = currentStep === index && !isDone;
            const isPending = !isDone && !isActive;

            return (
              <div
                key={step.id}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-500 ${
                  isDone    ? 'bg-green-50 border border-green-100' :
                  isActive  ? 'bg-blue-50 border border-blue-200 shadow-sm' :
                  isPending ? 'bg-gray-50 border border-transparent opacity-40' : ''
                }`}
              >
                {/* Status icon */}
                <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${
                  isDone   ? 'bg-green-500' :
                  isActive ? 'bg-blue-500' :
                             'bg-gray-300'
                }`}>
                  {isDone ? (
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : isActive ? (
                    <svg className="w-3 h-3 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-gray-400" />
                  )}
                </div>

                {/* Label */}
                <span className={`text-sm font-medium transition-colors duration-300 ${
                  isDone   ? 'text-green-700' :
                  isActive ? 'text-blue-700' :
                             'text-gray-400'
                }`}>
                  {step.label}
                </span>

                {/* Status tag */}
                {isDone && (
                  <span className="ml-auto text-xs text-green-600 font-semibold">Done</span>
                )}
                {isActive && (
                  <span className="ml-auto text-xs text-blue-500 font-semibold animate-pulse">Running…</span>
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
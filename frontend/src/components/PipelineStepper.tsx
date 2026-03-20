import React, { useState, useEffect } from 'react';

const PIPELINE_STEPS = [
  { id: 'upload',       label: 'Uploading audio file'      },
  { id: 'transcribe',   label: 'Transcribing with Whisper' },
  { id: 'annotate',     label: 'Identifying speakers'      },
  { id: 'pii',          label: 'Detecting PII'             },
  { id: 'tone',         label: 'Analysing tone'            },
  { id: 'completeness', label: 'Checking completeness'     },
  { id: 'accuracy',     label: 'Verifying accuracy'        },
  { id: 'scoring',      label: 'Calculating final score'   },
];

interface PipelineStepperProps {
  jobId: string | null;
}

const PipelineStepper: React.FC<PipelineStepperProps> = ({ jobId }) => {
  const [currentStep, setCurrentStep] = useState<string>('upload');
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  useEffect(() => {
    if (!jobId) return;

    // Must match: router prefix (/api/v1) + ws.py route (/ws/evaluation/{job_id})
    const wsUrl = `ws://localhost:8000/api/v1/ws/evaluation/${jobId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('[PipelineStepper] WebSocket connected for job:', jobId);
    };

    ws.onmessage = (event) => {
      try {
        const { step, status } = JSON.parse(event.data);

        if (status === 'complete') {
          setCompletedSteps(prev => [...prev, step]);

          const currentIndex = PIPELINE_STEPS.findIndex(s => s.id === step);
          if (currentIndex >= 0 && currentIndex + 1 < PIPELINE_STEPS.length) {
            setCurrentStep(PIPELINE_STEPS[currentIndex + 1].id);
          }
        }
      } catch (e) {
        console.warn('[PipelineStepper] Failed to parse WebSocket message:', e);
      }
    };

    ws.onerror = () => {
      console.warn('[PipelineStepper] WebSocket error — falling back to spinner');
    };

    ws.onclose = () => {
      console.log('[PipelineStepper] WebSocket closed');
    };

    return () => {
      ws.close();
    };
  }, [jobId]);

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
          {PIPELINE_STEPS.map((step) => {
            const isDone    = completedSteps.includes(step.id);
            const isActive  = currentStep === step.id && !isDone;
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
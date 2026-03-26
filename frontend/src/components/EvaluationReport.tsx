import React from 'react';
import { EvaluationResponse } from '../types';
import ScoreGauge from './ScoreGauge';
import GuardrailCard from './GuardrailCard';
import TranscriptViewer from './TranscriptViewer';
import ProcessingTime from './ProcessingTime';
import MetricsPanel from './MetricsPanel'; 
import SuggestedImprovements from './SuggestedImprovements';
import ResolutionCard from './ResolutionCard';
import { AudioPlayer } from './AudioPlayer';

interface Props {
  data: EvaluationResponse;
}

const EvaluationReport: React.FC<Props> = ({ data }) => {
  const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1';
  const backendHost = apiBase.replace('/api/v1', '');
  const fullAudioUrl = data.audio_url ? `${backendHost}${data.audio_url}` : null;

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100">
      
      {/* Audio Player */}
      {fullAudioUrl && (
        <AudioPlayer src={fullAudioUrl} label="Call Recording" />
      )}

      {/* 1. Header: Score & Badge */}
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Overall Quality</h2>
          <ScoreGauge score={data.overall_score} />
        </div>

        <div className="text-right">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Compliance</p>
          {(() => {
            const isPassed = data.compliance_status.includes('PASSED');
            const isReview = data.compliance_status.includes('REVIEW');

            // Parse failures out of "FAILED - X, Y, Z"
            const failurePart = data.compliance_status.includes(' - ')
              ? data.compliance_status.split(' - ')[1]
              : null;
            const failures = failurePart ? failurePart.split(', ') : [];

            return (
              <div className={`px-6 py-3 rounded-full font-bold text-sm tracking-wide text-left ${
                isPassed
                  ? 'bg-green-100 text-green-700 border border-green-200'
                  : isReview
                  ? 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                  : 'bg-red-100 text-red-700 border border-red-300'
              }`}>
                {isPassed || isReview || failures.length === 0 ? (
                  <span>{data.compliance_status}</span>
                ) : (
                  <>
                    <div className="font-black mb-1">FAILED — Critical Issues:</div>
                    <ul className="list-none space-y-0.5">
                      {failures.map((f, i) => (
                        <li key={i} className="text-xs font-semibold">• {f}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* Resolution Section */}
      {data.metrics?.resolution && (
        <ResolutionCard resolution={data.metrics.resolution} />
      )}

      {/* 2. Guardrails Section */}
      <section>
        <h3 className="text-lg font-bold text-gray-800 mb-4">Guardrail Checks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {Object.entries(data.guardrails).map(([name, gr]) => (
            <GuardrailCard key={name} name={name} gr={gr} />
          ))}
        </div>
      </section>

      {/* 3. Response Quality Metrics — shown below guardrails if present */}
      {data.metrics?.response_quality && (
        <MetricsPanel responseQuality={data.metrics.response_quality} /> 
      )}

      {/* 4. Transcript Viewer */}
      {data.transcript && (
        <TranscriptViewer
          transcript={data.transcript}
          guardrails={data.guardrails}
          metrics={data.metrics} // ← ADD THIS
        />
      )}

      {/* 5. Processing Time */}
      {data.processing_time && (
        <ProcessingTime processingTime={data.processing_time} />
      )}

      {/* 6. Suggested Improvements */}
      <SuggestedImprovements suggestions={data.suggestions ?? []} />

    </div>
  );
};

export default EvaluationReport;
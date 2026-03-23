import React from 'react';
import { EvaluationResponse } from '../types';
import ScoreGauge from './ScoreGauge';           // ← NEW
import GuardrailCard from './GuardrailCard';     // ← NEW
import TranscriptViewer from './TranscriptViewer'; // ← NEW
import ProcessingTime from './ProcessingTime';   // ← NEW
import ResolutionCard from './ResolutionCard';
import MetricsPanel from './MetricsPanel';
import { AudioPlayer } from './AudioPlayer';

interface Props {
  data: EvaluationResponse;
}

const EvaluationReport: React.FC<Props> = ({ data }) => {
  
    const confidenceValues = Object.values(data.guardrails)
       .map(gr => gr.confidence)
       .filter((c): c is number => c !== undefined);

     const avgConfidence = confidenceValues.length > 0
       ? Math.round(confidenceValues.reduce((a, b) => a + b, 0) / confidenceValues.length)
       : null;
  
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100">
      
      {/* Audio Player */}
      {data.audio_url && (
         <AudioPlayer src={data.audio_url} label={data.audio_url.split('/').pop() ?? ''} />
          )}

      {/* 1. Header: Score & Badge */}
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Overall Quality</h2>
          <ScoreGauge score={data.overall_score} />
           {avgConfidence !== null && (
            <p className="text-xs text-gray-500 mt-3 text-center">
              Average confidence: <span className="font-bold text-gray-700">{avgConfidence}%</span>
            </p>
          )}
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

      {/* Communication Quality Metrics */}
      {data.metrics?.response_quality && (
        <MetricsPanel responseQuality={data.metrics.response_quality} />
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

      {/* 3. Transcript Viewer (new section) */}
      {data.transcript && (
        <TranscriptViewer transcript={data.transcript} guardrails={data.guardrails} />
      )}

      {/* 4. Processing Time (new section) */}
      {data.processing_time && (
        <ProcessingTime processingTime={data.processing_time} />
      )}

    </div>
  );
};

export default EvaluationReport;
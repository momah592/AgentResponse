import React from 'react';
import { EvaluationResponse, GuardrailResult } from '../types';
import ScoreGauge from './ScoreGauge';
import GuardrailCard from './GuardrailCard';
import TranscriptViewer from './TranscriptViewer';
import ProcessingTime from './ProcessingTime';
import ResolutionCard from './ResolutionCard';
import MetricsPanel from './MetricsPanel';
import { AudioPlayer } from './AudioPlayer';
import SuggestedImprovements from './SuggestedImprovements';
import { CustomerContextBanner } from './CustomerContextBanner';
import ExportReportButton from './ExportReportButton';

interface Props {
  data: EvaluationResponse;
  evaluationId?: string;
}

const GUARDRAIL_ORDER = [
  'pii_detection',
  'tone_analysis',
  'completeness_check',
  'accuracy_check',
  'profanity_check',
  'brand_voice_check',
];

const EvaluationReport: React.FC<Props> = ({ data, evaluationId }) => {
  const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1';
  const backendHost = apiBase.replace('/api/v1', '');
  const fullAudioUrl = data.audio_url ? `${backendHost}${data.audio_url}` : null;
 
  const confidenceValues = Object.values(data.guardrails)
    .map(gr => gr.confidence)
    .filter((c): c is number => c !== undefined);
 
  const avgConfidence = confidenceValues.length > 0
    ? Math.round(confidenceValues.reduce((a, b) => a + b, 0) / confidenceValues.length)
    : null;
 
  const sortedGuardrails = GUARDRAIL_ORDER
    .filter(key => key in data.guardrails)
    .map(key => [key, data.guardrails[key]] as [string, GuardrailResult]);

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100 animate-scale-in">
      {data.warning && (
        <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 px-4 py-3 rounded-lg flex items-start gap-2">
          <span className="text-lg">⚠️</span>
          <div className="text-sm font-medium">{data.warning}</div>
        </div>
      )}

      {/* Audio Player */}
      {fullAudioUrl && (
        <AudioPlayer src={fullAudioUrl} label="Call Recording" />
      )}

      {/* 1. Header: Score & Badge */}
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <div className="flex items-center gap-4 mb-2">
            <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest">Overall Quality</h2>
            {evaluationId && <ExportReportButton evaluationId={evaluationId} />}
          </div>
          <ScoreGauge score={data.overall_score} />
          {avgConfidence !== null && (
            <p className="text-xs text-gray-500 mt-3 text-center">
              Average confidence: <span className="font-bold text-gray-700">{avgConfidence}%</span>
            </p>
          )}
        </div>

        <div className="text-right">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-3">Compliance</p>
          {(() => {
            const isPassed = data.compliance_status.includes('PASSED');
            const isReview = data.compliance_status.includes('REVIEW');

            const failurePart = data.compliance_status.includes(' - ')
              ? data.compliance_status.split(' - ')[1]
              : null;
            const failures = failurePart ? failurePart.split(', ') : [];

            return (
              <div className={`inline-block px-6 py-3 rounded-full font-black text-base tracking-wide text-left shadow-sm ${
                isPassed
                  ? 'bg-green-100 text-green-700 border-2 border-green-300'
                  : isReview
                  ? 'bg-yellow-100 text-yellow-700 border-2 border-yellow-400'
                  : 'bg-red-100 text-red-700 border-2 border-red-400'
              }`}>
                {isPassed || isReview || failures.length === 0 ? (
                  <span>{data.compliance_status}</span>
                ) : (
                  <>
                    <div className="font-black mb-1">FAILED — Critical Issues:</div>
                    <ul className="list-none space-y-0.5">
                      {failures.map((f, i) => (
                        <li key={i} className="text-sm font-semibold">• {f}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      {/* 2. Customer Context Banner */}
      {data.customer_context && (
        <CustomerContextBanner context={data.customer_context} />
      )}

      {/* Resolution Section */}
      {data.metrics?.resolution && (
        <ResolutionCard resolution={data.metrics.resolution} />
      )}

      {/* 3. Guardrails Section */}
      <section>
        <h3 className="text-lg font-bold text-gray-800 mb-4">Guardrail Checks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {sortedGuardrails.map(([name, gr]) => (
            <GuardrailCard key={name} name={name} gr={gr} />
          ))}
        </div>
      </section>

      {/* 4. Response Quality Metrics */}
      {data.metrics?.response_quality && (
        <MetricsPanel responseQuality={data.metrics.response_quality} />
      )}

      {/* 5. Transcript Viewer */}
      {data.transcript && (
        <TranscriptViewer
          transcript={data.transcript}
          guardrails={data.guardrails}
          metrics={data.metrics}
        />
      )}

      {/* 6. Processing Time */}
      {data.processing_time && (
        <ProcessingTime processingTime={data.processing_time} />
      )}

      {/* 7. Suggested Improvements */}
      <SuggestedImprovements suggestions={data.suggestions ?? []} />
    </div>
  );
};

export default EvaluationReport;
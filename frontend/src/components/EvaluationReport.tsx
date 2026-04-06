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
  agentId?: string;
}

const GUARDRAIL_ORDER = [
  'pii_detection',
  'tone_analysis',
  'completeness_check',
  'accuracy_check',
  'profanity_check',
  'brand_voice_check',
];

const EvaluationReport: React.FC<Props> = ({ data, evaluationId, agentId }) => {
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
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-4xl font-bold text-brand-blue">Evaluation Report</h1>
        <p className="text-gray-500 mt-2 text-lg">
          Detailed analysis of agent conversation quality
          {agentId && <span className="font-medium"> — Agent {agentId}</span>}
        </p>
      </div>
      
      <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100">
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

        {/* 1. Header Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Score Card */}
          <div className="bg-gray-50 rounded-xl p-6 flex flex-col items-center justify-center border border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-3">Overall Score</p>
            <ScoreGauge score={data.overall_score} />
            {avgConfidence !== null && (
              <p className="text-xs text-gray-500 mt-3">
                Confidence: <span className="font-semibold text-gray-700">{avgConfidence}%</span>
              </p>
            )}
          </div>

          {/* Agent & Export Card */}
          <div className="bg-gray-50 rounded-xl p-6 flex flex-col justify-between border border-gray-100">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-2">Agent Details</p>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-full bg-brand-blue text-white flex items-center justify-center text-sm font-bold">
                  {agentId ? agentId.slice(0, 2).toUpperCase() : 'AG'}
                </div>
                <div>
                  <p className="font-semibold text-gray-800">{agentId || 'Unknown Agent'}</p>
                  <p className="text-xs text-gray-500">Agent ID</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{new Date(data.evaluated_at).toLocaleDateString('en-IE', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}</span>
              </div>
            </div>
            
            {evaluationId && (
              <div className="mt-4">
                <ExportReportButton evaluationId={evaluationId} agentId={agentId} />
              </div>
            )}
          </div>

          {/* Compliance Card */}
          <div className="bg-gray-50 rounded-xl p-6 flex flex-col border border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-3">Compliance Status</p>
            
            {(() => {
              const isPassed = data.compliance_status.includes('PASSED');
              const isReview = data.compliance_status.includes('REVIEW');

              const failurePart = data.compliance_status.includes(' - ')
                ? data.compliance_status.split(' - ')[1]
                : null;
              const failures = failurePart ? failurePart.split(', ') : [];

              const statusConfig = isPassed
                ? { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300', icon: '✓', label: 'PASSED' }
                : isReview
                ? { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-400', icon: '⚠', label: 'REVIEW' }
                : { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-400', icon: '✗', label: 'FAILED' };

              return (
                <div className="flex-1 flex flex-col">
                  <div className={`flex items-center gap-3 px-4 py-3 rounded-lg ${statusConfig.bg} ${statusConfig.text} border ${statusConfig.border} mb-3`}>
                    <span className="text-xl">{statusConfig.icon}</span>
                    <span className="font-bold text-lg">{statusConfig.label}</span>
                  </div>
                  
                  {failures.length > 0 && (
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Critical Issues</p>
                      <ul className="space-y-1">
                        {failures.map((f, i) => (
                          <li key={i} className="text-sm text-red-600 flex items-start gap-2">
                            <span className="text-red-400 mt-0.5">•</span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {isPassed && (
                    <p className="text-sm text-gray-500 mt-2">All compliance checks passed successfully.</p>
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
    </div>
  );
};

export default EvaluationReport;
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
        </p>
      </div>
      
      <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100">
        {data.warning && (
          <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 px-4 py-3 rounded-lg flex items-start gap-2">
            <span className="text-lg">⚠️</span>
            <div className="text-sm font-medium">{data.warning}</div>
          </div>
        )}

        {/* 1. Header Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Score Card */}
          <div className="bg-gray-50 rounded-xl p-6 flex flex-col items-center border border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-4 text-center">Overall Score</p>
            <ScoreGauge score={data.overall_score} />
            
            {/* Spacer to push confidence bar to bottom */}
            <div className="flex-1 min-h-3" />
            
            {/* Confidence Bar - aligned with Export button */}
            {avgConfidence !== null && (
              <div className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Confidence</p>
                  <p className="font-semibold text-gray-800">{avgConfidence}%</p>
                </div>
              </div>
            )}
          </div>

          {/* Agent Details Card */}
          <div className="bg-gray-50 rounded-xl p-6 flex flex-col border border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-4 text-center">Agent Details</p>
            
            <div className="flex flex-col flex-1">
              {/* Agent ID Bar */}
              <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Agent ID</p>
                  <p className="font-semibold text-gray-800 truncate">{agentId || 'Unknown'}</p>
                </div>
              </div>
              
              {/* Spacer */}
              <div className="flex-1 min-h-3" />
              
              {/* Date Bar */}
              <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Evaluated</p>
                  <p className="font-semibold text-gray-800">
                    {new Date(data.evaluated_at).toLocaleDateString('en-IE', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                    {' - '}
                    {new Date(data.evaluated_at).toLocaleTimeString('en-IE', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
              
              {/* Spacer */}
              <div className="flex-1 min-h-3" />
              
              {/* Export Button Bar */}
              {evaluationId && (
                <ExportReportButton 
                  evaluationId={evaluationId} 
                  agentId={agentId} 
                  evaluationDate={data.evaluated_at}
                  fullWidth 
                />
              )}
            </div>
          </div>

          {/* Compliance Card */}
          <div className="bg-gray-50 rounded-xl p-6 flex flex-col border border-gray-100">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-4 text-center">Compliance Status</p>
            
            {(() => {
              const isPassed = data.compliance_status.includes('PASSED');
              const isReview = data.compliance_status.includes('REVIEW');

              const failedGuardrails = Object.entries(data.guardrails)
                .filter(([_, gr]) => !gr.passed)
                .map(([name, _]) => name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));

              const statusConfig = isPassed
                ? { 
                    bg: 'bg-green-100', 
                    text: 'text-green-700', 
                    border: 'border-green-300',
                    iconBg: 'bg-green-500',
                    label: 'PASSED'
                  }
                : isReview
                ? { 
                    bg: 'bg-yellow-100', 
                    text: 'text-yellow-700', 
                    border: 'border-yellow-400',
                    iconBg: 'bg-yellow-500',
                    label: 'REVIEW'
                  }
                : { 
                    bg: 'bg-red-100', 
                    text: 'text-red-700', 
                    border: 'border-red-400',
                    iconBg: 'bg-red-500',
                    label: 'FAILED'
                  };

              return (
                <div className="flex flex-col gap-3">
                  {/* Status Bar */}
                  <div className={`flex items-center justify-center gap-3 px-4 py-3 rounded-lg ${statusConfig.bg} ${statusConfig.text} border ${statusConfig.border}`}>
                    <div className={`w-6 h-6 rounded-full ${statusConfig.iconBg} text-white flex items-center justify-center flex-shrink-0`}>
                      {isPassed ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : isReview ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                    </div>
                    <span className="font-bold text-lg">{statusConfig.label}</span>
                  </div>
                  
                  {/* Failed/Review Guardrails List */}
                  {!isPassed && failedGuardrails.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-lg px-4 py-3">
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">
                        {isReview ? 'Guardrails Requiring Review' : 'Failed Guardrail Checks'}
                      </p>
                      <ul className="space-y-1.5">
                        {failedGuardrails.map((name, i) => (
                          <li key={i} className={`text-sm flex items-center gap-2 ${isReview ? 'text-yellow-700' : 'text-red-600'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isReview ? 'bg-yellow-500' : 'bg-red-500'}`}></span>
                            <span>{name}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {/* Success Message */}
                  {isPassed && (
                    <div className="bg-white border border-gray-200 rounded-lg px-4 py-3">
                      <p className="text-sm text-gray-500">All compliance checks passed successfully.</p>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Audio Player */}
        {fullAudioUrl && (
          <AudioPlayer src={fullAudioUrl} label="Call Recording" />
        )}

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
import React, { useState } from 'react';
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
  const [expandedGuardrail, setExpandedGuardrail] = useState<string | null>(null);

  const getCorrectedDate = (dateStr: string) => {
    if (!dateStr) return new Date();
    const utcFormatted = dateStr.endsWith('Z') || dateStr.includes('+') 
      ? dateStr 
      : `${dateStr}Z`;
    return new Date(utcFormatted);
  };

  const evaluationDate = getCorrectedDate(data.evaluated_at);

  const confidenceValues = Object.values(data.guardrails)
    .map(gr => gr.confidence)
    .filter((c): c is number => c !== undefined);

  const avgConfidence = confidenceValues.length > 0
    ? Math.round(confidenceValues.reduce((a, b) => a + b, 0) / confidenceValues.length)
    : null;

  const sortedGuardrails = GUARDRAIL_ORDER
    .filter(key => key in data.guardrails)
    .map(key => [key, data.guardrails[key]] as [string, GuardrailResult]);

  const isCompliant = data.compliance_status === 'PASSED';
  const isReview = data.compliance_status === 'WARNING';

  // Sentiment configuration mapping with dark mode support
  const sentimentConfig: Record<string, { icon: string; label: string; color: string }> = {
    satisfied: { icon: '😊', label: 'Positive', color: 'text-green-600 dark:text-green-400' },
    neutral: { icon: '😐', label: 'Neutral', color: 'text-gray-600 dark:text-gray-400' },
    frustrated: { icon: '😤', label: 'Frustrated', color: 'text-orange-600 dark:text-orange-400' },
    escalated: { icon: '🔺', label: 'Escalated', color: 'text-red-600 dark:text-red-400' },
  };

  const sentiment = data.metrics?.resolution?.customer_end_sentiment 
    ? sentimentConfig[data.metrics.resolution.customer_end_sentiment]
    : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-brand-blue dark:text-blue-400">Evaluation Report</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">
            Agent: <span className="font-semibold text-gray-700 dark:text-gray-300">{agentId || 'Unknown'}</span>
            <span className="mx-2">•</span>
            {evaluationDate.toLocaleDateString('en-IE', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'Europe/Dublin',
            })} at {evaluationDate.toLocaleTimeString('en-IE', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Europe/Dublin',
            })}
          </p>
        </div>
        {evaluationId && (
          <ExportReportButton 
            evaluationId={evaluationId} 
            agentId={agentId} 
            evaluationDate={data.evaluated_at}
          />
        )}
      </div>

      {/* Warning Banner */}
      {data.warning && (
        <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300 px-4 py-3 rounded-lg flex items-center gap-2">
          <span className="text-lg">⚠️</span>
          <p className="text-sm font-medium">{data.warning}</p>
        </div>
      )}

      {/* Summary Band */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
        <div className="grid grid-cols-3 gap-8">
          
          {/* Overall Score Section */}
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4 text-center">Overall Score</h3>
            <div className="flex flex-col items-center flex-1">
              <ScoreGauge score={data.overall_score} />
              <div className="flex-1" />
              {avgConfidence !== null && (
                <div className="w-full mt-4 bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-lg px-4 py-3">
                  <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1 text-center">Average Confidence</p>
                  <p className="text-lg font-bold text-gray-700 dark:text-gray-200 text-center">{avgConfidence}%</p>
                </div>
              )}
            </div>
          </div>

          {/* Compliance Status Section */}
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4 text-center">Compliance Status</h3>
            <div className="flex flex-col flex-1">
              <div className={`px-4 py-3 rounded-lg font-bold text-lg flex items-center justify-center gap-2 ${
                isCompliant 
                  ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' 
                  : isReview
                  ? 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400 border border-yellow-300 dark:border-yellow-700'
                  : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
              }`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  isCompliant ? 'bg-green-500' : isReview ? 'bg-yellow-500' : 'bg-red-500'
                } text-white flex-shrink-0`}>
                  {isCompliant ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : isReview ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
                {isCompliant ? 'PASSED' : isReview ? 'REVIEW' : 'FAILED'}
              </div>

              <div className="flex-1 min-h-3" />

              <div className="bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-lg px-4 py-3">
                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2 text-center">Guardrail Checks</p>
                <ul className="space-y-1.5">
                  {Object.entries(data.guardrails).map(([name, gr]) => {
                    const displayName = name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    return (
                      <li key={name} className="text-sm flex items-center gap-2">
                        {gr.passed ? (
                          <span className="w-4 h-4 rounded-full bg-green-500 text-white flex items-center justify-center flex-shrink-0">
                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center flex-shrink-0">
                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </span>
                        )}
                        <span className={gr.passed ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}>{displayName}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          {/* Summary Section */}
          <div className="flex flex-col">
            <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4 text-center">Summary</h3>
            <div className="flex flex-col flex-1">
              <div className="bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-lg px-4 py-3">
                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1 text-center">Resolution Score</p>
                <p className="text-xl font-bold text-brand-blue dark:text-blue-400 text-center">
                  {data.metrics?.resolution?.resolution_score !== undefined 
                    ? `${data.metrics.resolution.resolution_score * 10}%`
                    : '—'}
                </p>
              </div>
              <div className="flex-1 min-h-3" />
              <div className="bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-lg px-4 py-3">
                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1 text-center">Outcome</p>
                <p className="text-lg font-medium text-gray-800 dark:text-gray-200 text-center">
                  {data.metrics?.resolution?.resolution_success 
                    ? 'Issue Resolved' 
                    : data.metrics?.resolution 
                    ? 'Unresolved'
                    : '—'}
                </p>
              </div>
              <div className="flex-1 min-h-3" />
              <div className="bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-lg px-4 py-3">
                <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1 text-center">End Sentiment</p>
                {sentiment ? (
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-lg">{sentiment.icon}</span>
                    <span className={`text-lg font-medium ${sentiment.color}`}>{sentiment.label}</span>
                  </div>
                ) : (
                  <p className="text-lg font-medium text-gray-800 dark:text-gray-200 text-center">—</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Audio Player */}
      {fullAudioUrl && (
        <AudioPlayer src={fullAudioUrl} label="Call Recording" />
      )}

      {/* Customer Context Banner */}
      {data.customer_context && (
        <CustomerContextBanner context={data.customer_context} />
      )}

      {/* Resolution & Communication Quality Section */}
      {(data.metrics?.resolution || data.metrics?.response_quality) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {data.metrics?.resolution && (
            <ResolutionCard resolution={data.metrics.resolution} />
          )}
          {data.metrics?.response_quality && (
            <MetricsPanel responseQuality={data.metrics.response_quality} />
          )}
        </div>
      )}

      {/* Guardrails Section */}
      <section>
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 mb-4">Guardrail Checks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedGuardrails.map(([name, gr]) => (
            <GuardrailCard 
              key={name} 
              name={name} 
              gr={gr}
              isExpanded={expandedGuardrail === name}
              onToggleExpand={() => setExpandedGuardrail(
                expandedGuardrail === name ? null : name
              )}
            />
          ))}
        </div>
      </section>

      {/* Transcript Viewer */}
      {data.transcript && (
        <TranscriptViewer
          transcript={data.transcript}
          guardrails={data.guardrails}
          metrics={data.metrics}
        />
      )}

      {/* Processing Time */}
      {data.processing_time && (
        <ProcessingTime processingTime={data.processing_time} />
      )}

      {/* Suggested Improvements */}
      <SuggestedImprovements suggestions={data.suggestions ?? []} />
    </div>
  );
};

export default EvaluationReport;
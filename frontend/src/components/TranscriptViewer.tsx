import React, { useState } from 'react';
import { EvaluationResponse, Metrics } from '../types';

interface Props {
  transcript: string;
  guardrails: EvaluationResponse['guardrails'];
  metrics?: Metrics;
}

interface ViolationInfo {
  guardrail: string;
  description: string;
}

const TranscriptViewer: React.FC<Props> = ({ transcript, guardrails, metrics }) => {
  const [show, setShow] = useState(false);
  const [expandedLines, setExpandedLines] = useState<Set<number>>(new Set());
  const [activeViolation, setActiveViolation] = useState<string | null>(null);

  const lineViolationMap = new Map<string, ViolationInfo[]>();

  // Build the map logic (remains the same as your original implementation)
  Object.entries(guardrails).forEach(([name, gr]) => {
    if (gr.passed) return;
    const label = name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

    if (gr.line_violations && gr.line_violations.length > 0) {
      gr.line_violations.forEach(({ line_text, violation_description }) => {
        if (typeof line_text !== 'string' || !line_text) return;
        const key = line_text.trim();
        const existing = lineViolationMap.get(key) ?? [];
        lineViolationMap.set(key, [...existing, { guardrail: label, description: violation_description }]);
      });
    } else if (gr.offending_lines) {
      gr.offending_lines.forEach(line => {
        const lineStr: string = typeof line === 'string' ? line : (line as any).line_text ?? '';
        if (!lineStr) return;
        const key = lineStr.trim();
        const description = typeof line === 'string' ? gr.reason : (line as any).violation_description ?? gr.reason;
        const existing = lineViolationMap.get(key) ?? [];
        lineViolationMap.set(key, [...existing, { guardrail: label, description }]);
      });
    }
  });

  if (metrics?.response_quality) {
    const rq = metrics.response_quality;
    const qualityMetrics = [
      { key: 'relevance' as const, label: 'Relevance' },
      { key: 'clarity' as const, label: 'Clarity' },
      { key: 'conciseness' as const, label: 'Conciseness' },
    ];

    qualityMetrics.forEach(({ key, label }) => {
      const metric = rq[key];
      metric?.offending_lines?.forEach(line => {
        const trimmed = line.trim();
        const existing = lineViolationMap.get(trimmed) ?? [];
        lineViolationMap.set(trimmed, [...existing, { guardrail: label, description: metric.reason }]);
      });
    });
  }

  const lines = transcript.split('\n').filter(l => l.trim());

  const toggleLineExpanded = (index: number) => {
    setExpandedLines(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
        if (activeViolation?.startsWith(`${index}-`)) setActiveViolation(null);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const toggleViolation = (key: string) => {
    setActiveViolation(prev => prev === key ? null : key);
  };

  // DARK MODE ADAPTIVE STYLES
  const getLineStyle = (line: string): { border: string; bg: string; icon: React.ReactNode } => {
    if (lineViolationMap.has(line.trim())) {
      return {
        border: 'border-l-red-500',
        bg: 'bg-red-50 dark:bg-red-950/30',
        icon: (
          <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 flex items-center justify-center flex-shrink-0">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        ),
      };
    }
    if (line.startsWith('Agent:')) {
      return {
        border: 'border-l-brand-blue',
        bg: 'bg-blue-50 dark:bg-blue-950/20',
        icon: (
          <div className="w-6 h-6 rounded-full bg-brand-blue text-white flex items-center justify-center flex-shrink-0">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        ),
      };
    }
    if (line.startsWith('Customer:')) {
      return {
        border: 'border-l-gray-400 dark:border-l-gray-600',
        bg: 'bg-gray-50 dark:bg-gray-800/40',
        icon: (
          <div className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 flex items-center justify-center flex-shrink-0">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
        ),
      };
    }
    return {
      border: 'border-l-gray-200 dark:border-l-gray-700',
      bg: 'bg-white dark:bg-gray-900',
      icon: null,
    };
  };

  const formatLine = (line: string) => {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) return <span className="text-gray-700 dark:text-gray-300 text-sm">{line}</span>;
    const speaker = line.slice(0, colonIdx);
    const text = line.slice(colonIdx + 1).trim();
    const isAgent = line.startsWith('Agent:');
    return (
      <div>
        <span className={`text-xs font-semibold ${isAgent ? 'text-brand-blue dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
          {speaker}
        </span>
        <p className="text-sm text-gray-700 dark:text-gray-200 mt-0.5">{text}</p>
      </div>
    );
  };

  const violationCount = lines.filter(line => lineViolationMap.has(line.trim())).length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
      {/* Header */}
      <div 
        className="px-6 py-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
        onClick={() => setShow(!show)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-gray-100">Conversation Transcript</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">{lines.length} messages</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {violationCount > 0 && (
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800">
              {violationCount} Flagged Lines
            </span>
          )}
          <button className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300 hover:underline">
            <span>{show ? 'Hide transcript' : 'Show transcript'}</span>
            <svg 
              className={`w-4 h-4 transition-transform duration-200 ${show ? 'rotate-180' : ''}`} 
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {show && (
        <div className="border-t border-gray-100 dark:border-gray-700">
          {/* Legend */}
          <div className="px-6 py-3 bg-gray-50 dark:bg-gray-900/30 border-b border-gray-100 dark:border-gray-700 flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-gray-600 dark:text-gray-300">Legend:</span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-brand-blue" /> Agent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-gray-400 dark:bg-gray-600" /> Customer
            </span>
            {violationCount > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-500" /> Issue flagged
              </span>
            )}
          </div>

          <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
            {lines.map((line, i) => {
              const violations = lineViolationMap.get(line.trim());
              const hasViolations = violations && violations.length > 0;
              const isExpanded = expandedLines.has(i);
              const lineStyle = getLineStyle(line);
              const currentActiveViolation = activeViolation?.startsWith(`${i}-`)
                ? violations?.find(v => activeViolation === `${i}-${v.guardrail}`)
                : null;

              return (
                <div
                  key={i}
                  className={`p-3 rounded-lg border-l-4 ${lineStyle.border} ${lineStyle.bg} transition-all duration-200`}
                >
                  <div className="flex items-start gap-3">
                    {lineStyle.icon}
                    <div className="flex-1 min-w-0">
                      {formatLine(line)}

                      {hasViolations && (
                        <button
                          onClick={() => toggleLineExpanded(i)}
                          className="mt-2 flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300 hover:underline"
                        >
                          <span>{isExpanded ? 'Hide details' : 'Show details'}</span>
                          <svg 
                            className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
                            fill="none" stroke="currentColor" viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      )}

                      {hasViolations && isExpanded && (
                        <div className="mt-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            {violations.map((v, j) => {
                              const key = `${i}-${v.guardrail}`;
                              const isActive = activeViolation === key;
                              return (
                                <button
                                  key={j}
                                  onClick={() => toggleViolation(key)}
                                  className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${
                                    isActive 
                                      ? 'bg-red-600 dark:bg-red-500 text-white' 
                                      : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/60'
                                  }`}
                                >
                                  {v.guardrail}
                                </button>
                              );
                            })}
                          </div>

                          {currentActiveViolation && (
                            <div className="mt-2 p-3 bg-gray-800 dark:bg-black text-white rounded-lg text-sm shadow-lg border dark:border-gray-700">
                              <div className="flex items-start gap-2">
                                <svg className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <div>
                                  <p className="font-semibold text-red-400 text-xs uppercase tracking-wide mb-1">
                                    {currentActiveViolation.guardrail}
                                  </p>
                                  <p className="text-gray-200 leading-relaxed">{currentActiveViolation.description}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TranscriptViewer;
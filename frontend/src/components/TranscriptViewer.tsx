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
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);
  // "lineIndex-guardrailName"
  const [expanded, setExpanded] = useState<string | null>(null);

  // Build map: line_text → [{ guardrail, description }]
  const lineViolationMap = new Map<string, ViolationInfo[]>();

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

  // Add response quality offending lines to the violation map
  if (metrics?.response_quality) {
    const rq = metrics.response_quality;
    const qualityMetrics = [
      { key: 'relevance'   as const, label: 'Relevance'   },
      { key: 'clarity'     as const, label: 'Clarity'     },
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

  const failures = Object.entries(guardrails)
    .filter(([, gr]) => !gr.passed)
    .map(([name, gr]) => ({ name: name.replace(/_/g, ' '), reason: gr.reason }));

  const lines = transcript.split('\n').filter(l => l.trim());

  const lineClass = (line: string): string => {
    if (lineViolationMap.has(line.trim())) return 'border-l-4 border-red-400 bg-red-50 pl-3';
    if (line.startsWith('Agent:'))    return 'border-l-4 border-blue-300 bg-blue-50 pl-3';
    if (line.startsWith('Customer:')) return 'border-l-4 border-gray-200 bg-gray-50 pl-3';
    return 'pl-3';
  };

  const formatLine = (line: string) => {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) return <span className="text-gray-700 text-sm">{line}</span>;
    const speaker = line.slice(0, colonIdx + 1);
    const text    = line.slice(colonIdx + 1);
    const speakerColor = line.startsWith('Agent:') ? 'text-blue-700 font-bold' : 'text-gray-600 font-bold';
    return (
      <>
        <span className={`text-xs mr-2 ${speakerColor}`}>{speaker}</span>
        <span className="text-gray-700 text-sm">{text}</span>
      </>
    );
  };

  const isLineActive = (i: number) =>
    hoveredLine === i || expanded?.startsWith(`${i}-`);

  return (
    <section>
      <button
        onClick={() => setShow(!show)}
        className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors"
      >
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${show ? 'rotate-90' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
        {show ? 'Hide Transcript' : 'View Transcript'}
      </button>

      {show && (
        <div className="mt-4 space-y-4">
          {/* Legend */}
          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
            <span className="font-semibold">Highlights:</span>
            {lineViolationMap.size > 0 && (
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-sm bg-red-300 inline-block" /> Violation flagged (hover for details)
              </span>
            )}
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-sm bg-blue-200 inline-block" /> Agent
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-sm bg-gray-200 inline-block" /> Customer
            </span>
          </div>

          {/* Transcript lines */}
          <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 space-y-2 max-h-80 overflow-y-auto font-mono">
            {lines.map((line, i) => {
              const violations = lineViolationMap.get(line.trim());
              const active = violations && isLineActive(i);
              const activeViolation = expanded?.startsWith(`${i}-`)
                ? violations?.find(v => expanded === `${i}-${v.guardrail}`)
                : null;

              return (
                <div
                  key={i}
                  className={`py-1.5 rounded text-sm leading-relaxed ${lineClass(line)}`}
                  onMouseEnter={() => violations && setHoveredLine(i)}
                  onMouseLeave={() => {
                    setHoveredLine(null);
                    // Only close description if mouse leaves — keeps it readable
                    if (expanded?.startsWith(`${i}-`)) setExpanded(null);
                  }}
                >
                  {/* Line text */}
                  {formatLine(line)}

                  {/* Inline guardrail chips — appear below line text on hover, stay open while expanded */}
                  {active && (
                    <div className="mt-1 flex items-center gap-1 flex-wrap">
                      <span className="text-red-400 text-xs">⚠</span>
                      {violations!.map((v, j) => {
                        const key = `${i}-${v.guardrail}`;
                        const isOpen = expanded === key;
                        return (
                          <React.Fragment key={j}>
                            {j > 0 && <span className="text-gray-400 text-xs">,</span>}
                            <button
                              onClick={() => setExpanded(prev => prev === key ? null : key)}
                              className="text-xs text-white bg-gray-800 px-2 py-0.5 rounded underline decoration-dotted hover:bg-gray-700 transition-colors whitespace-nowrap"
                            >
                              {v.guardrail}
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  )}

                  {/* Description box — appears directly below the chips when one is clicked */}
                  {activeViolation && (
                    <div className="mt-1.5 px-3 py-2 bg-gray-800 text-white rounded-lg text-xs max-w-sm shadow-sm leading-relaxed">
                      <span className="font-semibold text-red-400">{activeViolation.guardrail}: </span>
                      {activeViolation.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Violation summary */}
          {failures.length > 0 && (
            <div className="space-y-2">
              {failures.map((f, i) => (
                <div key={i} className="flex gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-xs">
                  <span className="text-red-500 font-bold flex-shrink-0">⚠</span>
                  <div>
                    <span className="font-bold text-red-700 capitalize">{f.name}: </span>
                    <span className="text-gray-600">{f.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default TranscriptViewer;
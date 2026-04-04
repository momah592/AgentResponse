import React from 'react';
import { render, screen } from '@testing-library/react';
import EvaluationReport from '../EvaluationReport';
import { EvaluationResponse } from '../../types';

// Mock heavy sub-components
jest.mock('../ScoreGauge', () => ({
  __esModule: true,
  default: ({ score }: { score: number }) => <div data-testid="score-gauge">{score}</div>,
}));
jest.mock('../GuardrailCard', () => ({
  __esModule: true,
  default: ({ name }: { name: string }) => <div data-testid={`guardrail-${name}`}>{name}</div>,
}));
jest.mock('../TranscriptViewer', () => ({
  __esModule: true,
  default: () => <div data-testid="transcript-viewer" />,
}));
jest.mock('../ProcessingTime', () => ({
  __esModule: true,
  default: () => <div data-testid="processing-time" />,
}));
jest.mock('../ResolutionCard', () => ({
  __esModule: true,
  default: () => <div data-testid="resolution-card" />,
}));
jest.mock('../MetricsPanel', () => ({
  __esModule: true,
  default: () => <div data-testid="metrics-panel" />,
}));
jest.mock('../AudioPlayer', () => ({
  AudioPlayer: () => <div data-testid="audio-player" />,
}));
jest.mock('../SuggestedImprovements', () => ({
  __esModule: true,
  default: () => <div data-testid="suggested-improvements" />,
}));
jest.mock('../CustomerContextBanner', () => ({
  CustomerContextBanner: () => <div data-testid="customer-context-banner" />,
}));
jest.mock('../ExportReportButton', () => ({
  __esModule: true,
  default: () => <button data-testid="export-report-button">Export Report</button>,
}));

const baseEvaluation: EvaluationResponse = {
  job_id: 'job-001',
  id: 'eval-001',
  conversation_id: 'conv-001',
  transcript: 'Agent: Hello\nCustomer: Hi',
  overall_score: 8.5,
  compliance_status: 'PASSED',
  guardrails: {
    pii_detection: { passed: true, score: 9, reason: 'No PII', offending_lines: [] },
    tone_analysis: { passed: true, score: 8, reason: 'Good tone', offending_lines: [] },
  },
  evaluated_at: '2024-01-15T10:00:00Z',
  processing_time: {
    transcription: 10,
    evaluation: 15,
    redaction: 2,
    total: 27,
  },
};

describe('EvaluationReport', () => {
  it('renders the overall score gauge', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByTestId('score-gauge')).toBeInTheDocument();
    expect(screen.getByTestId('score-gauge')).toHaveTextContent('8.5');
  });

  it('renders the Overall Quality label', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByText('Overall Quality')).toBeInTheDocument();
  });

  it('renders PASSED compliance status', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByText(/PASSED/)).toBeInTheDocument();
  });

  it('renders FAILED compliance status', () => {
    render(<EvaluationReport data={{ ...baseEvaluation, compliance_status: 'FAILED' }} />);
    expect(screen.getByText(/FAILED/)).toBeInTheDocument();
  });

  it('renders transcript viewer', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByTestId('transcript-viewer')).toBeInTheDocument();
  });

  it('renders processing time', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByTestId('processing-time')).toBeInTheDocument();
  });

  it('renders guardrail cards for each guardrail', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByTestId('guardrail-pii_detection')).toBeInTheDocument();
    expect(screen.getByTestId('guardrail-tone_analysis')).toBeInTheDocument();
  });

  it('renders suggested improvements', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.getByTestId('suggested-improvements')).toBeInTheDocument();
  });

  it('renders warning banner when warning is present', () => {
    const withWarning = { ...baseEvaluation, warning: 'Audio quality was low' };
    render(<EvaluationReport data={withWarning} />);
    expect(screen.getByText('Audio quality was low')).toBeInTheDocument();
  });

  it('does not render warning banner when no warning', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.queryByText(/Audio quality/)).not.toBeInTheDocument();
  });

  it('renders export button when evaluationId is provided', () => {
    render(<EvaluationReport data={baseEvaluation} evaluationId="eval-001" />);
    expect(screen.getByTestId('export-report-button')).toBeInTheDocument();
  });

  it('does not render export button when no evaluationId', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.queryByTestId('export-report-button')).not.toBeInTheDocument();
  });

  it('renders audio player when audio_url is present', () => {
    const withAudio = { ...baseEvaluation, audio_url: '/audio/call.mp3' };
    render(<EvaluationReport data={withAudio} />);
    expect(screen.getByTestId('audio-player')).toBeInTheDocument();
  });

  it('does not render audio player when no audio_url', () => {
    render(<EvaluationReport data={baseEvaluation} />);
    expect(screen.queryByTestId('audio-player')).not.toBeInTheDocument();
  });

  it('renders metrics panel when response_quality is present', () => {
    const withMetrics = {
      ...baseEvaluation,
      metrics: {
        response_quality: {
          relevance: { score: 8, reason: 'Relevant', offending_lines: [] },
          clarity: { score: 7, reason: 'Clear', offending_lines: [] },
          conciseness: { score: 6, reason: 'Concise', offending_lines: [] },
          confidence: 85,
        },
      },
    };
    render(<EvaluationReport data={withMetrics} />);
    expect(screen.getByTestId('metrics-panel')).toBeInTheDocument();
  });

  it('renders resolution card when resolution metrics present', () => {
    const withResolution = {
      ...baseEvaluation,
      metrics: {
        resolution: {
          resolution_success: true,
          resolution_score: 8,
          initial_issue: 'Billing issue',
          resolution_summary: 'Resolved',
          customer_end_sentiment: 'satisfied' as const,
          confidence: 90,
        },
      },
    };
    render(<EvaluationReport data={withResolution} />);
    expect(screen.getByTestId('resolution-card')).toBeInTheDocument();
  });

  it('renders customer context banner when customer_context present', () => {
    const withContext = {
      ...baseEvaluation,
      customer_context: {
        customer_sentiment: 'cooperative' as const,
        problem_clarity: 'clear' as const,
        context_summary: 'Customer was cooperative',
        informational: true as const,
      },
    };
    render(<EvaluationReport data={withContext} />);
    expect(screen.getByTestId('customer-context-banner')).toBeInTheDocument();
  });

  it('renders average confidence when guardrails have confidence values', () => {
    const withConfidence = {
      ...baseEvaluation,
      guardrails: {
        pii_detection: { passed: true, score: 9, reason: 'No PII', offending_lines: [], confidence: 90 },
        tone_analysis: { passed: true, score: 8, reason: 'Good tone', offending_lines: [], confidence: 80 },
      },
    };
    render(<EvaluationReport data={withConfidence} />);
    expect(screen.getByText(/Average confidence:/)).toBeInTheDocument();
    expect(screen.getByText('85%')).toBeInTheDocument();
  });
});

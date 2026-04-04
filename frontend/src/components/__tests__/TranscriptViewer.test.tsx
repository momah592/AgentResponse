import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TranscriptViewer from '../TranscriptViewer';
import { GuardrailResult } from '../../types';

describe('TranscriptViewer', () => {
  const transcript = `Agent: Hello, how can I help you today?
Customer: I have a billing issue.
Agent: I understand, let me look into that for you.`;

  const passedGuardrails: Record<string, GuardrailResult> = {
    pii_detection: { passed: true, score: 9, reason: 'No PII found', offending_lines: [] },
    tone_analysis: { passed: true, score: 8, reason: 'Tone was appropriate', offending_lines: [] },
  };

  const failedGuardrails: Record<string, GuardrailResult> = {
    pii_detection: {
      passed: false,
      score: 2,
      reason: 'Phone number was disclosed',
      offending_lines: ['Agent: Hello, how can I help you today?'],
    },
  };

  it('renders "View Transcript" button initially', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    expect(screen.getByText('View Transcript')).toBeInTheDocument();
  });

  it('does not show transcript content before toggling', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    expect(screen.queryByText('Agent: Hello, how can I help you today?')).not.toBeInTheDocument();
  });

  it('shows transcript when "View Transcript" is clicked', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    expect(screen.getByText(/Hello, how can I help you today\?/)).toBeInTheDocument();
  });

  it('shows "Hide Transcript" button after expanding', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    expect(screen.getByText('Hide Transcript')).toBeInTheDocument();
  });

  it('hides transcript when "Hide Transcript" is clicked', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    fireEvent.click(screen.getByText('Hide Transcript'));
    expect(screen.queryByText(/Hello, how can I help you today\?/)).not.toBeInTheDocument();
  });

  it('renders legend when transcript is shown', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    expect(screen.getByText('Highlights:')).toBeInTheDocument();
    expect(screen.getByText('Agent')).toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();
  });

  it('renders violation summary for failed guardrails', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={failedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    expect(screen.getByText('Phone number was disclosed')).toBeInTheDocument();
  });

  it('shows violation legend item when there are violations', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={failedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    expect(screen.getByText(/Violation flagged/)).toBeInTheDocument();
  });

  it('does not show violation legend when all guardrails pass', () => {
    render(<TranscriptViewer transcript={transcript} guardrails={passedGuardrails} />);
    fireEvent.click(screen.getByText('View Transcript'));
    expect(screen.queryByText(/Violation flagged/)).not.toBeInTheDocument();
  });
});

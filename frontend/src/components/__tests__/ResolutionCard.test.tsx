import React from 'react';
import { render, screen } from '@testing-library/react';
import ResolutionCard from '../ResolutionCard';
import { ResolutionMetric } from '../../types';

describe('ResolutionCard', () => {
  const resolvedResolution: ResolutionMetric = {
    resolution_success: true,
    resolution_score: 8,
    initial_issue: 'Customer could not access account',
    resolution_summary: 'Password reset successfully completed',
    customer_end_sentiment: 'satisfied',
    confidence: 90,
  };

  const unresolvedResolution: ResolutionMetric = {
    resolution_success: false,
    resolution_score: 3,
    initial_issue: 'Billing discrepancy not resolved',
    resolution_summary: 'Issue escalated to billing team',
    customer_end_sentiment: 'frustrated',
    confidence: 75,
  };

  it('renders "Resolution Outcome" heading', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('Resolution Outcome')).toBeInTheDocument();
  });

  it('shows Resolved badge when resolution_success is true', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });

  it('shows Unresolved badge when resolution_success is false', () => {
    render(<ResolutionCard resolution={unresolvedResolution} />);
    expect(screen.getByText('Unresolved')).toBeInTheDocument();
  });

  it('renders resolution score', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('renders initial issue', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('Customer could not access account')).toBeInTheDocument();
  });

  it('renders resolution summary', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('Password reset successfully completed')).toBeInTheDocument();
  });

  it('shows satisfied sentiment', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('Customer left Satisfied')).toBeInTheDocument();
  });

  it('shows frustrated sentiment', () => {
    render(<ResolutionCard resolution={unresolvedResolution} />);
    expect(screen.getByText('Customer left Frustrated')).toBeInTheDocument();
  });

  it('shows neutral sentiment', () => {
    const neutral: ResolutionMetric = { ...resolvedResolution, customer_end_sentiment: 'neutral' };
    render(<ResolutionCard resolution={neutral} />);
    expect(screen.getByText('Customer left Neutral')).toBeInTheDocument();
  });

  it('shows escalated sentiment', () => {
    const escalated: ResolutionMetric = { ...resolvedResolution, customer_end_sentiment: 'escalated' };
    render(<ResolutionCard resolution={escalated} />);
    expect(screen.getByText('Customer left Escalated')).toBeInTheDocument();
  });

  it('shows low confidence warning when confidence < 50', () => {
    const lowConf: ResolutionMetric = { ...unresolvedResolution, confidence: 40 };
    render(<ResolutionCard resolution={lowConf} />);
    expect(screen.getByText(/Low confidence \(40%\)/)).toBeInTheDocument();
  });

  it('does not show confidence warning when confidence >= 50', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.queryByText(/Low confidence/)).not.toBeInTheDocument();
  });

  it('renders check mark for resolved outcome', () => {
    render(<ResolutionCard resolution={resolvedResolution} />);
    expect(screen.getByText('✓')).toBeInTheDocument();
  });

  it('renders cross mark for unresolved outcome', () => {
    render(<ResolutionCard resolution={unresolvedResolution} />);
    expect(screen.getByText('✗')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import MetricsPanel from '../MetricsPanel';
import { ResponseQualityMetric } from '../../types';

describe('MetricsPanel', () => {
  const responseQuality: ResponseQualityMetric = {
    relevance: { score: 8, reason: 'Response was on topic', offending_lines: [] },
    clarity: { score: 7, reason: 'Explanation was clear', offending_lines: [] },
    conciseness: { score: 6, reason: 'Could be more concise', offending_lines: ['This line was too long'] },
    confidence: 85,
  };

  it('renders Communication Quality heading', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Communication Quality')).toBeInTheDocument();
  });

  it('renders Relevance metric label', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Relevance')).toBeInTheDocument();
  });

  it('renders Clarity metric label', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Clarity')).toBeInTheDocument();
  });

  it('renders Conciseness metric label', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Conciseness')).toBeInTheDocument();
  });

  it('renders relevance score', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('renders clarity score', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('renders conciseness score', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('renders confidence value', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Confidence: 85%')).toBeInTheDocument();
  });

  it('renders metric reason texts', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Response was on topic')).toBeInTheDocument();
    expect(screen.getByText('Explanation was clear')).toBeInTheDocument();
    expect(screen.getByText('Could be more concise')).toBeInTheDocument();
  });

  it('renders metric descriptions', () => {
    render(<MetricsPanel responseQuality={responseQuality} />);
    expect(screen.getByText('Stayed on topic')).toBeInTheDocument();
    expect(screen.getByText('Easy to understand')).toBeInTheDocument();
    expect(screen.getByText('Efficient wording')).toBeInTheDocument();
  });
});

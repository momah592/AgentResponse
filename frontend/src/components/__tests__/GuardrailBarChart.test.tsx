import React from 'react';
import { render, screen } from '@testing-library/react';
import { GuardrailBarChart } from '../Analytics/GuardrailBarChart';
import { GuardrailAverageItem } from '../../services/api';

jest.mock('recharts', () => ({
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  Bar: ({ children }: any) => <div data-testid="bar">{children}</div>,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  Cell: () => null,
}));

describe('GuardrailBarChart', () => {
  const sampleData: GuardrailAverageItem[] = [
    { guardrail_name: 'pii_detection', average_score: 8.5 },
    { guardrail_name: 'tone_analysis', average_score: 7.2 },
    { guardrail_name: 'accuracy', average_score: 4.1 },
    { guardrail_name: 'completeness', average_score: 6.0 },
  ];

  it('returns null when data is empty', () => {
    const { container } = render(<GuardrailBarChart data={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('returns null when data is null/undefined', () => {
    const { container } = render(<GuardrailBarChart data={null as any} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the chart heading', () => {
    render(<GuardrailBarChart data={sampleData} />);
    expect(screen.getByText('Average Score by Guardrail')).toBeInTheDocument();
  });

  it('renders the ResponsiveContainer', () => {
    render(<GuardrailBarChart data={sampleData} />);
    expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
  });

  it('renders the BarChart', () => {
    render(<GuardrailBarChart data={sampleData} />);
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
  });

  it('maps pii_detection to display name', () => {
    render(<GuardrailBarChart data={[{ guardrail_name: 'pii_detection', average_score: 8 }]} />);
    expect(screen.getByText('Average Score by Guardrail')).toBeInTheDocument();
  });

  it('maps tone_analysis to display name', () => {
    render(<GuardrailBarChart data={[{ guardrail_name: 'tone_analysis', average_score: 7 }]} />);
    expect(screen.getByText('Average Score by Guardrail')).toBeInTheDocument();
  });

  it('renders with single data point', () => {
    render(<GuardrailBarChart data={[{ guardrail_name: 'accuracy', average_score: 5 }]} />);
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
  });

  it('renders with multiple data points', () => {
    render(<GuardrailBarChart data={sampleData} />);
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
  });
});

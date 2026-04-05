import React from 'react';
import { render, screen } from '@testing-library/react';
import { KpiCard } from '../Dashboard/KpiCard';

describe('KpiCard', () => {
  const defaultProps = {
    label: 'Total Evaluations',
    value: '142',
    icon: <span data-testid="test-icon">icon</span>,
  };

  it('renders the label', () => {
    render(<KpiCard {...defaultProps} />);
    expect(screen.getByText('Total Evaluations')).toBeInTheDocument();
  });

  it('renders the value', () => {
    render(<KpiCard {...defaultProps} />);
    expect(screen.getByText('142')).toBeInTheDocument();
  });

  it('renders the icon', () => {
    render(<KpiCard {...defaultProps} />);
    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
  });

  it('renders optional subtext when provided', () => {
    render(<KpiCard {...defaultProps} subtext="Last 30 days" />);
    expect(screen.getByText('Last 30 days')).toBeInTheDocument();
  });

  it('does not render subtext when not provided', () => {
    render(<KpiCard {...defaultProps} />);
    expect(screen.queryByText('Last 30 days')).not.toBeInTheDocument();
  });

  it('renders with numeric string values', () => {
    render(<KpiCard {...defaultProps} value="99.5%" />);
    expect(screen.getByText('99.5%')).toBeInTheDocument();
  });
});

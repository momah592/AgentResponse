import React from 'react';
import { render, screen } from '@testing-library/react';
import CustomerContextBanner from '../CustomerContextBanner';
import { CustomerContext } from '../../types';

describe('CustomerContextBanner', () => {
  const baseContext: CustomerContext = {
    customer_sentiment: 'cooperative',
    problem_clarity: 'clear',
    context_summary: 'Customer called about a billing issue and was cooperative throughout.',
    informational: true,
  };

  it('renders the banner header', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText('Call Context — Customer Behaviour')).toBeInTheDocument();
  });

  it('renders the informational note', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText('Does not affect agent score')).toBeInTheDocument();
  });

  it('renders customer sentiment', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText('cooperative')).toBeInTheDocument();
  });

  it('renders problem clarity', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText('clear')).toBeInTheDocument();
  });

  it('renders context summary', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText(baseContext.context_summary)).toBeInTheDocument();
  });

  it('renders hostile sentiment', () => {
    render(<CustomerContextBanner context={{ ...baseContext, customer_sentiment: 'hostile' }} />);
    expect(screen.getByText('hostile')).toBeInTheDocument();
  });

  it('renders neutral sentiment', () => {
    render(<CustomerContextBanner context={{ ...baseContext, customer_sentiment: 'neutral' }} />);
    expect(screen.getByText('neutral')).toBeInTheDocument();
  });

  it('renders vague problem clarity', () => {
    render(<CustomerContextBanner context={{ ...baseContext, problem_clarity: 'vague' }} />);
    expect(screen.getByText('vague')).toBeInTheDocument();
  });

  it('renders incoherent problem clarity', () => {
    render(<CustomerContextBanner context={{ ...baseContext, problem_clarity: 'incoherent' }} />);
    expect(screen.getByText('incoherent')).toBeInTheDocument();
  });

  it('renders sentiment label', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText('Customer sentiment:')).toBeInTheDocument();
  });

  it('renders problem clarity label', () => {
    render(<CustomerContextBanner context={baseContext} />);
    expect(screen.getByText('Problem clarity:')).toBeInTheDocument();
  });
});

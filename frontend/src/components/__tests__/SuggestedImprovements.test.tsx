import React from 'react';
import { render, screen } from '@testing-library/react';
import SuggestedImprovements from '../SuggestedImprovements';

describe('SuggestedImprovements', () => {
  it('renders no-improvements message when suggestions list is empty', () => {
    render(<SuggestedImprovements suggestions={[]} />);
    expect(
      screen.getByText('No improvements needed — all guardrails passed!')
    ).toBeInTheDocument();
  });

  it('renders no-improvements message when suggestions is falsy', () => {
    render(<SuggestedImprovements suggestions={null as any} />);
    expect(
      screen.getByText('No improvements needed — all guardrails passed!')
    ).toBeInTheDocument();
  });

  it('renders the section heading when suggestions exist', () => {
    const suggestions = [
      { guardrail: 'tone_analysis', issue: 'Tone was too aggressive', suggestion: 'Use softer language', priority: 'high' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('Suggested Improvements')).toBeInTheDocument();
  });

  it('renders guardrail name formatted correctly', () => {
    const suggestions = [
      { guardrail: 'tone_analysis', issue: 'Tone was too aggressive', suggestion: 'Use softer language', priority: 'high' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('Tone Analysis')).toBeInTheDocument();
  });

  it('renders the issue text', () => {
    const suggestions = [
      { guardrail: 'pii_detection', issue: 'PII was disclosed', suggestion: 'Avoid sharing personal data', priority: 'high' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('PII was disclosed')).toBeInTheDocument();
  });

  it('renders the suggestion text', () => {
    const suggestions = [
      { guardrail: 'pii_detection', issue: 'PII was disclosed', suggestion: 'Avoid sharing personal data', priority: 'high' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('Avoid sharing personal data')).toBeInTheDocument();
  });

  it('renders High priority badge', () => {
    const suggestions = [
      { guardrail: 'pii_detection', issue: 'issue', suggestion: 'suggestion', priority: 'high' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('renders Medium priority badge', () => {
    const suggestions = [
      { guardrail: 'pii_detection', issue: 'issue', suggestion: 'suggestion', priority: 'medium' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('Medium')).toBeInTheDocument();
  });

  it('renders Low priority badge', () => {
    const suggestions = [
      { guardrail: 'pii_detection', issue: 'issue', suggestion: 'suggestion', priority: 'low' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('Low')).toBeInTheDocument();
  });

  it('renders multiple suggestions', () => {
    const suggestions = [
      { guardrail: 'tone_analysis', issue: 'Tone issue', suggestion: 'Suggestion A', priority: 'high' as const },
      { guardrail: 'accuracy_check', issue: 'Accuracy issue', suggestion: 'Suggestion B', priority: 'medium' as const },
    ];
    render(<SuggestedImprovements suggestions={suggestions} />);
    expect(screen.getByText('Suggestion A')).toBeInTheDocument();
    expect(screen.getByText('Suggestion B')).toBeInTheDocument();
    expect(screen.getByText('Tone Analysis')).toBeInTheDocument();
    expect(screen.getByText('Accuracy Check')).toBeInTheDocument();
  });
});

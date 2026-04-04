import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ModelComparisonPanel from '../ModelComparisonPanel';
import { ModelComparison } from '../../types';

describe('ModelComparisonPanel', () => {
  const agreementComparison: ModelComparison = {
    model_a: { passed: true, score: 8, reason: 'Model A passed reason' },
    model_b: { passed: true, score: 7, reason: 'Model B passed reason' },
    agreement: true,
    meta_judge: {
      agreed: true,
      final_passed: true,
      final_score: 7.5,
      confidence: 90,
      reasoning: 'Both models agree the guardrail passed',
    },
  };

  const disagreementComparison: ModelComparison = {
    model_a: { passed: true, score: 8, reason: 'Model A passed reason' },
    model_b: { passed: false, score: 3, reason: 'Model B failed reason' },
    agreement: false,
    meta_judge: {
      agreed: false,
      final_passed: false,
      final_score: 4,
      confidence: 70,
      reasoning: 'Models disagreed, meta judge resolved to fail',
    },
  };

  it('renders nothing when meta_judge is missing', () => {
    const { container } = render(
      <ModelComparisonPanel comparison={{ ...agreementComparison, meta_judge: null as any }} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when meta_judge has no final_score', () => {
    const { container } = render(
      <ModelComparisonPanel comparison={{
        ...agreementComparison,
        meta_judge: { ...agreementComparison.meta_judge, final_score: undefined as any },
      }} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders toggle button', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    expect(screen.getByText('Model comparison')).toBeInTheDocument();
  });

  it('does not show expanded panel by default', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    expect(screen.queryByText('Meta-Judge Final Verdict')).not.toBeInTheDocument();
  });

  it('expands panel when toggle is clicked', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('Meta-Judge Final Verdict')).toBeInTheDocument();
  });

  it('shows model names when expanded', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('model_a')).toBeInTheDocument();
    expect(screen.getByText('model_b')).toBeInTheDocument();
  });

  it('shows meta-judge final score when expanded', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('7.5/10')).toBeInTheDocument();
  });

  it('shows meta-judge confidence when expanded', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('(90% confidence)')).toBeInTheDocument();
  });

  it('shows "Models agreed" badge when models agree', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('Models agreed')).toBeInTheDocument();
  });

  it('shows "Resolved disagreement" badge when models disagree', () => {
    render(<ModelComparisonPanel comparison={disagreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('Resolved disagreement')).toBeInTheDocument();
  });

  it('shows "Models disagreed" warning badge in toggle when models disagree', () => {
    render(<ModelComparisonPanel comparison={disagreementComparison} />);
    expect(screen.getByText('Models disagreed')).toBeInTheDocument();
  });

  it('collapses panel when toggle is clicked again', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.queryByText('Meta-Judge Final Verdict')).not.toBeInTheDocument();
  });

  it('shows meta-judge reasoning when expanded', () => {
    render(<ModelComparisonPanel comparison={agreementComparison} />);
    fireEvent.click(screen.getByText('Model comparison'));
    expect(screen.getByText('Both models agree the guardrail passed')).toBeInTheDocument();
  });
});

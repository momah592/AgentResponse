import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import GuardrailCard from '../GuardrailCard';
import { GuardrailResult } from '../../types';

// Mock ModelComparisonPanel to isolate GuardrailCard
jest.mock('../ModelComparisonPanel', () => ({
  __esModule: true,
  default: () => <div data-testid="model-comparison-panel" />,
}));

describe('GuardrailCard', () => {
  const passedGuardrail: GuardrailResult = {
    passed: true,
    score: 9,
    severity: 'low',
    reason: 'No PII detected in the conversation.',
    confidence: 95,
  };

  const failedGuardrail: GuardrailResult = {
    passed: false,
    score: 3,
    severity: 'high',
    reason: 'Customer phone number was disclosed during the call.',
    confidence: 88,
  };

  describe('Known guardrail names', () => {
    it('formats pii_detection as "PII Detection"', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('PII Detection')).toBeInTheDocument();
    });

    it('formats tone_analysis as "Tone Analysis"', () => {
      render(<GuardrailCard name="tone_analysis" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('Tone Analysis')).toBeInTheDocument();
    });

    it('formats completeness_check as "Completeness"', () => {
      render(<GuardrailCard name="completeness_check" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('Completeness')).toBeInTheDocument();
    });

    it('formats unknown names by replacing underscores', () => {
      render(<GuardrailCard name="custom_check" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('Custom Check')).toBeInTheDocument();
    });
  });

  describe('Passed state', () => {
    it('shows Passed severity badge', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('Passed')).toBeInTheDocument();
    });

    it('renders the score', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('9')).toBeInTheDocument();
    });

    it('renders check mark for passed guardrail', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('✓')).toBeInTheDocument();
    });

    it('shows the reason text for passed guardrail', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('No PII detected in the conversation.')).toBeInTheDocument();
    });

    it('does not show "Show details" button for passed guardrail', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.queryByText(/Show details/)).not.toBeInTheDocument();
    });
  });

  describe('Failed state', () => {
    it('shows severity badge for failed guardrail', () => {
      render(<GuardrailCard name="pii_detection" gr={failedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('High')).toBeInTheDocument();
    });

    it('renders cross mark for failed guardrail', () => {
      render(<GuardrailCard name="pii_detection" gr={failedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('✗')).toBeInTheDocument();
    });

    it('shows "Show details" button for failed guardrail', () => {
      render(<GuardrailCard name="pii_detection" gr={failedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText(/Show details/)).toBeInTheDocument();
    });

    it('expands details when "Show details" is clicked', () => {
      render(<GuardrailCard name="pii_detection" gr={failedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      fireEvent.click(screen.getByText(/Show details/));
      // Reason should now appear in expanded section
      const reasons = screen.getAllByText('Customer phone number was disclosed during the call.');
      expect(reasons.length).toBeGreaterThanOrEqual(1);
    });

    it('shows "Hide details" button after expanding', () => {
      render(<GuardrailCard name="pii_detection" gr={failedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      fireEvent.click(screen.getByText(/Show details/));
      expect(screen.getByText(/Hide details/)).toBeInTheDocument();
    });

    it('collapses details when "Hide details" is clicked', () => {
      render(<GuardrailCard name="pii_detection" gr={failedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      fireEvent.click(screen.getByText(/Show details/));
      fireEvent.click(screen.getByText(/Hide details/));
      expect(screen.getByText(/Show details/)).toBeInTheDocument();
    });
  });

  describe('Confidence indicator', () => {
    it('renders confidence percentage', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('95%')).toBeInTheDocument();
    });

    it('shows low confidence warning when confidence < 50', () => {
      const lowConf = { ...passedGuardrail, confidence: 45 };
      render(<GuardrailCard name="pii_detection" gr={lowConf} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByText('Low confidence — consider manual review')).toBeInTheDocument();
    });

    it('does not show low confidence warning when confidence >= 50', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.queryByText('Low confidence — consider manual review')).not.toBeInTheDocument();
    });

    it('does not render confidence section when confidence is undefined', () => {
      const noConf = { ...passedGuardrail, confidence: undefined };
      render(<GuardrailCard name="pii_detection" gr={noConf} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.queryByText('Confidence')).not.toBeInTheDocument();
    });
  });

  describe('Model comparison', () => {
    it('renders model comparison panel when model_comparison is provided', () => {
      const withComparison: GuardrailResult = {
        ...passedGuardrail,
        model_comparison: {
          model_a: { passed: true, score: 9, reason: 'Model A reason' },
          model_b: { passed: true, score: 8, reason: 'Model B reason' },
          agreement: true,
          meta_judge: {
            agreed: true,
            final_passed: true,
            final_score: 8.5,
            confidence: 90,
            reasoning: 'Models agreed',
          },
        },
      };
      render(<GuardrailCard name="pii_detection" gr={withComparison} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.getByTestId('model-comparison-panel')).toBeInTheDocument();
    });

    it('does not render model comparison panel when not provided', () => {
      render(<GuardrailCard name="pii_detection" gr={passedGuardrail} isExpanded={false} onToggleExpand={() => {}} />);
      expect(screen.queryByTestId('model-comparison-panel')).not.toBeInTheDocument();
    });
  });
});

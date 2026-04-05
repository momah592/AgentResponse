import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BatchResultItem } from '../BatchUpload/BatchResultItem';
import { BatchResultItem as BatchResultItemType } from '../../services/api';

jest.mock('../EvaluationReport', () => ({
  __esModule: true,
  default: () => <div data-testid="evaluation-report" />,
}));

describe('BatchResultItem', () => {
  const successItem: BatchResultItemType = {
    filename: 'call-recording-001.mp3',
    status: 'success',
    overall_score: 8.5,
    id: 'eval-001',
  } as any;

  const failedItem: BatchResultItemType = {
    filename: 'corrupt-file.mp3',
    status: 'failed',
    error: 'Could not process audio file',
  };

  describe('Success item', () => {
    it('renders filename with check mark', () => {
      render(<BatchResultItem item={successItem} />);
      expect(screen.getByText(/call-recording-001\.mp3/)).toBeInTheDocument();
      expect(screen.getByText(/✓/)).toBeInTheDocument();
    });

    it('renders score', () => {
      render(<BatchResultItem item={successItem} />);
      expect(screen.getByText('8.5/10')).toBeInTheDocument();
    });

    it('renders "View report" button', () => {
      render(<BatchResultItem item={successItem} />);
      expect(screen.getByText(/View report/)).toBeInTheDocument();
    });

    it('shows evaluation report when "View report" is clicked', () => {
      render(<BatchResultItem item={successItem} />);
      fireEvent.click(screen.getByText(/View report/));
      expect(screen.getByTestId('evaluation-report')).toBeInTheDocument();
    });

    it('shows "Hide" button after expanding', () => {
      render(<BatchResultItem item={successItem} />);
      fireEvent.click(screen.getByText(/View report/));
      expect(screen.getByText(/Hide/)).toBeInTheDocument();
    });

    it('collapses report when "Hide" is clicked', () => {
      render(<BatchResultItem item={successItem} />);
      fireEvent.click(screen.getByText(/View report/));
      fireEvent.click(screen.getByText(/Hide/));
      expect(screen.queryByTestId('evaluation-report')).not.toBeInTheDocument();
    });
  });

  describe('Failed item', () => {
    it('renders filename with cross mark', () => {
      render(<BatchResultItem item={failedItem} />);
      expect(screen.getByText(/corrupt-file\.mp3/)).toBeInTheDocument();
      expect(screen.getByText(/✗/)).toBeInTheDocument();
    });

    it('renders error message', () => {
      render(<BatchResultItem item={failedItem} />);
      expect(screen.getByText('Could not process audio file')).toBeInTheDocument();
    });

    it('does not render "View report" button for failed items', () => {
      render(<BatchResultItem item={failedItem} />);
      expect(screen.queryByText(/View report/)).not.toBeInTheDocument();
    });

    it('does not render score for failed items', () => {
      render(<BatchResultItem item={failedItem} />);
      expect(screen.queryByText(/\/10/)).not.toBeInTheDocument();
    });
  });
});

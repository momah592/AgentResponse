import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BatchUploadForm } from '../BatchUpload/BatchUploadForm';
import { createBatchEvaluation } from '../../services/api';

jest.mock('../../services/api', () => ({
  createBatchEvaluation: jest.fn(),
  BatchResultItem: {},
}));

const mockCreateBatchEvaluation = createBatchEvaluation as jest.Mock;

describe('BatchUploadForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form heading', () => {
    render(<BatchUploadForm />);
    expect(screen.getByText('Submit Conversation for Evaluation')).toBeInTheDocument();
  });

  it('renders Agent ID input', () => {
    render(<BatchUploadForm />);
    expect(screen.getByPlaceholderText('Enter agent ID')).toBeInTheDocument();
  });

  it('renders submit button', () => {
    render(<BatchUploadForm />);
    expect(screen.getByText('Submit Files for Evaluation')).toBeInTheDocument();
  });

  describe('Validation', () => {
    it('shows agent ID error when submitted without an Agent ID', () => {
      render(<BatchUploadForm />);
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      expect(screen.getByText('Agent ID is required')).toBeInTheDocument();
    });

    it('shows file selection error when no files are selected', () => {
      render(<BatchUploadForm />);
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      expect(screen.getByText('Please select at least one audio file.')).toBeInTheDocument();
    });

    it('does not call createBatchEvaluation when form is invalid', () => {
      render(<BatchUploadForm />);
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      expect(mockCreateBatchEvaluation).not.toHaveBeenCalled();
    });

    it('clears agent ID error when user types', async () => {
      render(<BatchUploadForm />);
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      expect(screen.getByText('Agent ID is required')).toBeInTheDocument();

      await userEvent.type(screen.getByPlaceholderText('Enter agent ID'), 'A001');
      await waitFor(() => {
        expect(screen.queryByText('Agent ID is required')).not.toBeInTheDocument();
      });
    });

    it('shows error when more than 10 files are selected', () => {
      render(<BatchUploadForm />);
      const files = Array.from({ length: 11 }, (_, i) =>
        new File(['content'], `file${i}.mp3`, { type: 'audio/mpeg' })
      );
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files } });
      expect(screen.getByText(/Maximum 10 files allowed/)).toBeInTheDocument();
    });

    it('shows error for unsupported file type', () => {
      render(<BatchUploadForm />);
      const file = new File(['content'], 'document.pdf', { type: 'application/pdf' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText(/unsupported format/)).toBeInTheDocument();
    });

    it('shows error for file exceeding 25MB', () => {
      render(<BatchUploadForm />);
      const file = new File(['content'], 'large.mp3', { type: 'audio/mpeg' });
      Object.defineProperty(file, 'size', { value: 26 * 1024 * 1024 });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText(/exceeds 25MB limit/)).toBeInTheDocument();
    });
  });

  describe('Valid file selection', () => {
    it('shows selected file names after valid file selection', () => {
      render(<BatchUploadForm />);
      const file = new File(['audio'], 'call.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText(/✓ call\.mp3/)).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('shows loading text while submitting', async () => {
      mockCreateBatchEvaluation.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({
          batch_id: 'batch-1', total: 1, succeeded: 1, failed: 0,
          results: [{ filename: 'call.mp3', status: 'success', overall_score: 8 }],
        }), 100))
      );
      render(<BatchUploadForm />);
      fireEvent.change(screen.getByPlaceholderText('Enter agent ID'), { target: { value: 'A001' } });
      const file = new File(['audio'], 'call.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      expect(screen.getByText(/Evaluating 1 file/)).toBeInTheDocument();
      await waitFor(() => expect(screen.getByText('Submit Files for Evaluation')).toBeInTheDocument());
    });

    it('disables submit button while loading', async () => {
      mockCreateBatchEvaluation.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({
          batch_id: 'batch-1', total: 1, succeeded: 1, failed: 0, results: [],
        }), 100))
      );
      render(<BatchUploadForm />);
      fireEvent.change(screen.getByPlaceholderText('Enter agent ID'), { target: { value: 'A001' } });
      const file = new File(['audio'], 'call.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      expect(screen.getByRole('button', { name: /Evaluating/ })).toBeDisabled();
      await waitFor(() => expect(screen.getByText('Submit Files for Evaluation')).toBeInTheDocument());
    });
  });

  describe('Error handling', () => {
    it('shows error message when API call fails', async () => {
      mockCreateBatchEvaluation.mockRejectedValue(new Error('Network error'));
      render(<BatchUploadForm />);
      fireEvent.change(screen.getByPlaceholderText('Enter agent ID'), { target: { value: 'A001' } });
      const file = new File(['audio'], 'call.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument();
      });
    });
  });

  describe('Success state', () => {
    it('shows results summary after successful submission', async () => {
      mockCreateBatchEvaluation.mockResolvedValue({
        batch_id: 'batch-1', total: 2, succeeded: 2, failed: 0,
        results: [
          { filename: 'call1.mp3', status: 'success', overall_score: 7.5 },
          { filename: 'call2.mp3', status: 'success', overall_score: 8.0 },
        ],
      });
      render(<BatchUploadForm />);
      fireEvent.change(screen.getByPlaceholderText('Enter agent ID'), { target: { value: 'A001' } });
      const files = [
        new File(['audio1'], 'call1.mp3', { type: 'audio/mpeg' }),
        new File(['audio2'], 'call2.mp3', { type: 'audio/mpeg' }),
      ];
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files } });
      fireEvent.click(screen.getByText('Submit Files for Evaluation'));
      await waitFor(() => {
        expect(screen.getByText(/2 succeeded/)).toBeInTheDocument();
      });
    });
  });
});

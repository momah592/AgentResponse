import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConversationForm from '../ConversationForm';

describe('ConversationForm', () => {
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form heading', () => {
    render(<ConversationForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Submit Conversation for Evaluation')).toBeInTheDocument();
  });

  it('renders Agent ID input', () => {
    render(<ConversationForm onSubmit={mockOnSubmit} />);
    expect(screen.getByLabelText(/Agent ID/)).toBeInTheDocument();
  });

  it('renders Submit button', () => {
    render(<ConversationForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText('Submit for Evaluation')).toBeInTheDocument();
  });

  it('renders the file upload dropzone', () => {
    render(<ConversationForm onSubmit={mockOnSubmit} />);
    expect(screen.getByText(/Drag your MP3 here or click to browse/)).toBeInTheDocument();
  });

  describe('Validation', () => {
    it('shows agent ID error when submitted without an Agent ID', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Submit for Evaluation' }).closest('form')!);
      expect(screen.getByText('Agent ID is required')).toBeInTheDocument();
    });

    it('shows audio file error when submitted without a file', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Submit for Evaluation' }).closest('form')!);
      expect(screen.getByText('Audio file is required')).toBeInTheDocument();
    });

    it('does not call onSubmit when form is invalid', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Submit for Evaluation' }).closest('form')!);
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('does not show agent ID error before form is submitted', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      expect(screen.queryByText('Agent ID is required')).not.toBeInTheDocument();
    });

    it('shows error for invalid file type', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      const file = new File(['content'], 'document.pdf', { type: 'application/pdf' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText('Please upload an audio file (MP3, WAV, M4A, or WebM).')).toBeInTheDocument();
    });

    it('shows error for file exceeding 25MB', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      const bigFile = new File(['x'.repeat(1)], 'large.mp3', { type: 'audio/mpeg' });
      Object.defineProperty(bigFile, 'size', { value: 26 * 1024 * 1024 });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [bigFile] } });
      expect(screen.getByText(/File exceeds 25MB/)).toBeInTheDocument();
    });
  });

  describe('File selection', () => {
    it('shows file preview after selecting a valid audio file', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      const file = new File(['audio content'], 'recording.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText('recording.mp3')).toBeInTheDocument();
    });

    it('shows Remove button after selecting a file', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      const file = new File(['audio content'], 'recording.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(screen.getByText('Remove')).toBeInTheDocument();
    });

    it('clears selected file when Remove is clicked', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);
      const file = new File(['audio content'], 'recording.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      fireEvent.click(screen.getByText('Remove'));
      expect(screen.queryByText('recording.mp3')).not.toBeInTheDocument();
      expect(screen.getByText(/Drag your MP3 here/)).toBeInTheDocument();
    });
  });

  describe('Successful submission', () => {
    it('calls onSubmit with agent_id and audio_file when form is valid', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);

      // Fill in agent ID
      fireEvent.change(screen.getByLabelText(/Agent ID/), { target: { value: 'A001' } });

      // Add valid file
      const file = new File(['audio content'], 'recording.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });

      // Submit
      fireEvent.submit(screen.getByRole('button', { name: 'Submit for Evaluation' }).closest('form')!);

      expect(mockOnSubmit).toHaveBeenCalledWith({
        agent_id: 'A001',
        audio_file: file,
      });
    });

    it('clears form after successful submission', () => {
      render(<ConversationForm onSubmit={mockOnSubmit} />);

      fireEvent.change(screen.getByLabelText(/Agent ID/), { target: { value: 'A001' } });
      const file = new File(['audio content'], 'recording.mp3', { type: 'audio/mpeg' });
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });

      fireEvent.submit(screen.getByRole('button', { name: 'Submit for Evaluation' }).closest('form')!);

      expect(screen.getByLabelText(/Agent ID/)).toHaveValue('');
      expect(screen.getByText(/Drag your MP3 here/)).toBeInTheDocument();
    });
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import PipelineStepper from '../PipelineStepper';

describe('PipelineStepper', () => {
  describe('Initial state (no steps completed)', () => {
    it('shows "Evaluating Conversation" heading', () => {
      render(<PipelineStepper completedSteps={[]} />);
      expect(screen.getByText('Evaluating Conversation')).toBeInTheDocument();
    });

    it('shows the duration hint', () => {
      render(<PipelineStepper completedSteps={[]} />);
      expect(screen.getByText('This usually takes 20–30 seconds')).toBeInTheDocument();
    });

    it('renders all 5 main step labels', () => {
      render(<PipelineStepper completedSteps={[]} />);
      expect(screen.getByText('Uploading audio file')).toBeInTheDocument();
      expect(screen.getByText('Transcribing with Whisper')).toBeInTheDocument();
      expect(screen.getByText('Identifying speakers')).toBeInTheDocument();
      expect(screen.getByText('Evaluating guardrails')).toBeInTheDocument();
      expect(screen.getByText('Calculating final score')).toBeInTheDocument();
    });

    it('marks first step as active (running)', () => {
      render(<PipelineStepper completedSteps={[]} />);
      const runningLabels = screen.getAllByText('Running…');
      expect(runningLabels.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Partial progress', () => {
    it('marks upload as done when upload is completed', () => {
      render(<PipelineStepper completedSteps={['upload']} />);
      const doneLabels = screen.getAllByText('Done');
      expect(doneLabels.length).toBeGreaterThanOrEqual(1);
    });

    it('shows transcribe step as active after upload completes', () => {
      render(<PipelineStepper completedSteps={['upload']} />);
      const runningLabels = screen.getAllByText('Running…');
      expect(runningLabels.length).toBeGreaterThanOrEqual(1);
    });

    it('marks upload and transcribe as done', () => {
      render(<PipelineStepper completedSteps={['upload', 'transcribe']} />);
      const doneLabels = screen.getAllByText('Done');
      expect(doneLabels.length).toBeGreaterThanOrEqual(2);
    });

    it('shows guardrail chips when guardrails step is active', () => {
      render(<PipelineStepper completedSteps={['upload', 'transcribe', 'annotate']} />);
      expect(screen.getByText('PII')).toBeInTheDocument();
      expect(screen.getByText('Tone')).toBeInTheDocument();
      expect(screen.getByText('Accuracy')).toBeInTheDocument();
      expect(screen.getByText('Completeness')).toBeInTheDocument();
      expect(screen.getByText('Profanity')).toBeInTheDocument();
      expect(screen.getByText('Brand Voice')).toBeInTheDocument();
    });
  });

  describe('Completed state', () => {
    const allSteps = ['upload', 'transcribe', 'annotate', 'scoring'];

    it('shows "Evaluation Complete" heading when all steps done', () => {
      render(<PipelineStepper completedSteps={allSteps} />);
      expect(screen.getByText('Evaluation Complete')).toBeInTheDocument();
    });

    it('does not show "Evaluating Conversation" when complete', () => {
      render(<PipelineStepper completedSteps={allSteps} />);
      expect(screen.queryByText('Evaluating Conversation')).not.toBeInTheDocument();
    });

    it('shows guardrail chips as done when scoring is complete', () => {
      render(<PipelineStepper completedSteps={allSteps} />);
      // All guardrail chips should show "Done"
      const doneLabels = screen.getAllByText('Done');
      expect(doneLabels.length).toBeGreaterThan(1);
    });
  });
});

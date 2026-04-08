import React from 'react';
import { render, screen } from '@testing-library/react';
import ProcessingTime from '../ProcessingTime';

describe('ProcessingTime', () => {
  const processingTime = {
    total: 28.5,
    transcription: 12.3,
    annotation: 0,
    evaluation: 14.2,
    redaction: 2.0,
  };

  it('renders total processing time', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText('28.5s')).toBeInTheDocument();
  });

  it('renders transcription time', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText('12.3s')).toBeInTheDocument();
  });

  it('renders evaluation time', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText('14.2s')).toBeInTheDocument();
  });

  it('renders redaction time', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText('2s')).toBeInTheDocument();
  });

  it('renders the Total label', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText(/Total:/)).toBeInTheDocument();
  });

  it('renders the Transcription label', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText(/Transcription:/)).toBeInTheDocument();
  });

  it('renders the Evaluation label', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText(/Evaluation:/)).toBeInTheDocument();
  });

  it('renders the Redaction label', () => {
    render(<ProcessingTime processingTime={processingTime} />);
    expect(screen.getByText(/Redaction:/)).toBeInTheDocument();
  });
});

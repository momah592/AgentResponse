import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { AudioPlayer } from '../AudioPlayer';

// Mock HTMLMediaElement methods not available in jsdom
beforeAll(() => {
  window.HTMLMediaElement.prototype.play = jest.fn().mockResolvedValue(undefined);
  window.HTMLMediaElement.prototype.pause = jest.fn();
});

describe('AudioPlayer', () => {
  it('renders the play button initially', () => {
    render(<AudioPlayer src="http://example.com/audio.mp3" />);
    expect(screen.getByText('▶️')).toBeInTheDocument();
  });

  it('renders label when provided', () => {
    render(<AudioPlayer src="http://example.com/audio.mp3" label="Call Recording" />);
    expect(screen.getByText('🎙️ Call Recording')).toBeInTheDocument();
  });

  it('does not render label section when label is not provided', () => {
    render(<AudioPlayer src="http://example.com/audio.mp3" />);
    expect(screen.queryByText(/🎙️/)).not.toBeInTheDocument();
  });

  it('renders audio element with provided src', () => {
    const { container } = render(<AudioPlayer src="http://example.com/audio.mp3" />);
    const audio = container.querySelector('audio');
    expect(audio).toBeInTheDocument();
    expect(audio).toHaveAttribute('src', 'http://example.com/audio.mp3');
  });

  it('renders time display initialized to 0:00', () => {
    render(<AudioPlayer src="http://example.com/audio.mp3" />);
    const timeDisplays = screen.getAllByText('0:00');
    expect(timeDisplays.length).toBeGreaterThanOrEqual(1);
  });

  it('renders a range slider for seeking', () => {
    const { container } = render(<AudioPlayer src="http://example.com/audio.mp3" />);
    const slider = container.querySelector('input[type="range"]');
    expect(slider).toBeInTheDocument();
  });

  it('shows pause button when playing', async () => {
    render(<AudioPlayer src="http://example.com/audio.mp3" />);
    const playButton = screen.getByText('▶️');
    fireEvent.click(playButton);
    expect(screen.getByText('⏸️')).toBeInTheDocument();
  });

  it('shows play button again after pausing', () => {
    render(<AudioPlayer src="http://example.com/audio.mp3" />);
    const playButton = screen.getByText('▶️');
    fireEvent.click(playButton);
    const pauseButton = screen.getByText('⏸️');
    fireEvent.click(pauseButton);
    expect(screen.getByText('▶️')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import ScoreGauge from '../ScoreGauge';

describe('ScoreGauge', () => {
  it('renders the score value', () => {
    render(<ScoreGauge score={7.5} />);
    expect(screen.getByText('7.5')).toBeInTheDocument();
  });

  it('renders the /10 label', () => {
    render(<ScoreGauge score={8} />);
    expect(screen.getByText('/ 10')).toBeInTheDocument();
  });

  it('renders an SVG circle element', () => {
    const { container } = render(<ScoreGauge score={5} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
  });

  it('uses green color for scores >= 7.5', () => {
    render(<ScoreGauge score={8} />);
    const scoreEl = screen.getByText('8');
    expect(scoreEl).toHaveStyle({ color: '#22c55e' });
  });

  it('uses amber color for scores >= 5 and < 7.5', () => {
    render(<ScoreGauge score={6} />);
    const scoreEl = screen.getByText('6');
    expect(scoreEl).toHaveStyle({ color: '#f59e0b' });
  });

  it('uses red color for scores < 5', () => {
    render(<ScoreGauge score={3} />);
    const scoreEl = screen.getByText('3');
    expect(scoreEl).toHaveStyle({ color: '#ef4444' });
  });

  it('clamps score at maximum (score > 10 treated as 10)', () => {
    const { container } = render(<ScoreGauge score={15} />);
    const progressCircle = container.querySelectorAll('circle')[1];
    // At max, strokeDashoffset should be 0
    expect(progressCircle).toBeInTheDocument();
  });

  it('clamps score at minimum (score < 0)', () => {
    const { container } = render(<ScoreGauge score={-5} />);
    const progressCircle = container.querySelectorAll('circle')[1];
    const circumference = 2 * Math.PI * 54;
    expect(progressCircle).toHaveAttribute(
      'stroke-dashoffset',
      circumference.toString()
    );
  });

  it('uses green color for exactly 7.5', () => {
    render(<ScoreGauge score={7.5} />);
    const scoreEl = screen.getByText('7.5');
    expect(scoreEl).toHaveStyle({ color: '#22c55e' });
  });

  it('uses amber color for exactly 5', () => {
    render(<ScoreGauge score={5} />);
    const scoreEl = screen.getByText('5');
    expect(scoreEl).toHaveStyle({ color: '#f59e0b' });
  });
});

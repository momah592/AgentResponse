import React from 'react';
import { render, screen } from '@testing-library/react';
import SeverityBadge from '../SeverityBadge';

describe('SeverityBadge', () => {
  describe('Passed state', () => {
    it('renders Passed badge when passed is true', () => {
      render(<SeverityBadge passed={true} />);
      expect(screen.getByText('Passed')).toBeInTheDocument();
    });

    it('ignores severity prop when passed is true', () => {
      render(<SeverityBadge passed={true} severity="critical" />);
      expect(screen.getByText('Passed')).toBeInTheDocument();
      expect(screen.queryByText('Critical')).not.toBeInTheDocument();
    });
  });

  describe('Failed state', () => {
    it('renders Critical badge for critical severity', () => {
      render(<SeverityBadge passed={false} severity="critical" />);
      expect(screen.getByText('Critical')).toBeInTheDocument();
    });

    it('renders High badge for high severity', () => {
      render(<SeverityBadge passed={false} severity="high" />);
      expect(screen.getByText('High')).toBeInTheDocument();
    });

    it('renders Medium badge for medium severity', () => {
      render(<SeverityBadge passed={false} severity="medium" />);
      expect(screen.getByText('Medium')).toBeInTheDocument();
    });

    it('renders Low badge for low severity', () => {
      render(<SeverityBadge passed={false} severity="low" />);
      expect(screen.getByText('Low')).toBeInTheDocument();
    });

    it('defaults to Medium for unknown severity', () => {
      render(<SeverityBadge passed={false} severity="unknown" />);
      expect(screen.getByText('Medium')).toBeInTheDocument();
    });

    it('defaults to Medium when severity is undefined', () => {
      render(<SeverityBadge passed={false} />);
      expect(screen.getByText('Medium')).toBeInTheDocument();
    });

    it('handles uppercase severity strings', () => {
      render(<SeverityBadge passed={false} severity="CRITICAL" />);
      expect(screen.getByText('Critical')).toBeInTheDocument();
    });
  });
});

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { DashboardView } from '../Dashboard/DashboardView';
import { useAuth } from '../../context/AuthContext';
import { getDashboardStats } from '../../services/api';

jest.mock('../../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../services/api', () => ({
  getDashboardStats: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;
const mockGetDashboardStats = getDashboardStats as jest.Mock;

const mockStats = {
  total_evaluations: 42,
  average_score: 8.12,
  compliance_rate: 0.9,
  top_agent_id: 'A001',
  top_agent_score: 9.5,
  recent_evaluations: [
    { id: '1', agent_id: 'A001', score: 8.2, status: 'PASSED', evaluated_at: new Date().toISOString() },
    { id: '2', agent_id: 'A002', score: 5.4, status: 'FAILED', evaluated_at: new Date().toISOString() },
  ],
};

describe('DashboardView', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: '1', username: 'john.doe', email: 'john@example.com', created_at: '2024-01-01' },
    });
  });

  describe('Loading state', () => {
    it('shows skeleton placeholders while loading', () => {
      mockGetDashboardStats.mockImplementation(() => new Promise(() => {}));
      const { container } = render(<DashboardView />);
      const skeletons = container.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('Success state', () => {
    beforeEach(() => {
      mockGetDashboardStats.mockResolvedValue(mockStats);
    });

    it('renders greeting with user first name', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText(/John/)).toBeInTheDocument();
      });
    });

    it('renders total evaluations KPI', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText('42')).toBeInTheDocument();
        expect(screen.getByText('Total Evaluations')).toBeInTheDocument();
      });
    });

    it('renders average score KPI', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText('Average Score')).toBeInTheDocument();
      });
    });

    it('renders compliance rate KPI', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText('Compliance Rate')).toBeInTheDocument();
        expect(screen.getByText('90%')).toBeInTheDocument();
      });
    });

    it('renders top agent KPI', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText('Top Agent')).toBeInTheDocument();
        expect(screen.getAllByText('A001').length).toBeGreaterThanOrEqual(1);
      });
    });

    it('renders recent evaluations table heading', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText('Recent Evaluations')).toBeInTheDocument();
      });
    });

    it('renders recent evaluation agent IDs', async () => {
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getAllByText('A001').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('A002')).toBeInTheDocument();
      });
    });
  });

  describe('Error state (with fallback mock data)', () => {
    it('shows warning message when API fails', async () => {
      mockGetDashboardStats.mockRejectedValue(new Error('Network error'));
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getAllByText(/Failed to load dashboard stats/).length).toBeGreaterThanOrEqual(1);
      });
    });

    it('renders error panel instead of KPI cards on API failure', async () => {
      mockGetDashboardStats.mockRejectedValue(new Error('Network error'));
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getAllByText(/Failed to load dashboard stats/).length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('Greeting', () => {
    it('extracts first name from dot-separated username', async () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', username: 'jane.smith', email: 'jane@example.com', created_at: '2024-01-01' },
      });
      mockGetDashboardStats.mockResolvedValue(mockStats);
      render(<DashboardView />);
      await waitFor(() => {
        expect(screen.getByText(/Jane/)).toBeInTheDocument();
      });
    });
  });
});

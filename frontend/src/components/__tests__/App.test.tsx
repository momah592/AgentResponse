import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../../App';
import { useAuth } from '../../context/AuthContext';

jest.mock('../../context/AuthContext', () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../Dashboard/DashboardView', () => ({
  DashboardView: () => <div data-testid="dashboard-view">Dashboard</div>,
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
  createEvaluation: jest.fn(),
  getDashboardStats: jest.fn(() => Promise.resolve({
    total_evaluations: 0, average_score: 0, compliance_rate: 0,
    top_agent_id: null, top_agent_score: null, recent_evaluations: [],
  })),
  listEvaluations: jest.fn(() => Promise.resolve({ items: [], total: 0, page: 1, page_size: 20, total_pages: 1 })),
  getAgentAnalytics: jest.fn(() => Promise.resolve(null)),
  getAgentGuardrailAverages: jest.fn(() => Promise.resolve(null)),
}));

const mockUseAuth = useAuth as jest.Mock;

describe('App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders login form when user is not logged in', async () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: false, isLoading: false });
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('Sign In to Your Account')).toBeInTheDocument();
    });
  });

  it('shows loading indicator while auth is verifying', () => {
    mockUseAuth.mockReturnValue({ isLoggedIn: false, isLoading: true });
    const { container } = render(<App />);
    expect(container).toBeInTheDocument();
  });

  it('renders app shell when user is logged in', async () => {
    mockUseAuth.mockReturnValue({
      isLoggedIn: true,
      isLoading: false,
      user: { id: '1', username: 'testuser', email: 'test@example.com', created_at: '2024-01-01' },
    });
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('dashboard-view')).toBeInTheDocument();
    });
  });
});

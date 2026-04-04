import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Sidebar } from '../Layout/Sidebar';
import { useAuth } from '../../context/AuthContext';

jest.mock('../../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;

describe('Sidebar', () => {
  const mockOnNavigate = jest.fn();

  const defaultUser = {
    id: '1',
    username: 'johndoe',
    email: 'john@example.com',
    created_at: '2024-01-01',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({ user: defaultUser });
  });

  describe('Rendering', () => {
    it('renders the ConvoGuard brand name', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      expect(screen.getByText('ConvoGuard')).toBeInTheDocument();
    });

    it('renders all navigation items', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Upload')).toBeInTheDocument();
      expect(screen.getByText('Analytics')).toBeInTheDocument();
      expect(screen.getByText('History')).toBeInTheDocument();
      expect(screen.getByText('Guardrails')).toBeInTheDocument();
    });

    it('renders user username', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      expect(screen.getByText('johndoe')).toBeInTheDocument();
    });

    it('renders user email', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });

    it('renders user initials in avatar', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      expect(screen.getByText('JO')).toBeInTheDocument();
    });

    it('renders "U" initials when user is null', () => {
      mockUseAuth.mockReturnValue({ user: null });
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      expect(screen.getByText('U')).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    it('calls onNavigate with "dashboard" when Dashboard is clicked', () => {
      render(<Sidebar currentView="upload" onNavigate={mockOnNavigate} />);
      fireEvent.click(screen.getByText('Dashboard'));
      expect(mockOnNavigate).toHaveBeenCalledWith('dashboard');
    });

    it('calls onNavigate with "upload" when Upload is clicked', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      fireEvent.click(screen.getByText('Upload'));
      expect(mockOnNavigate).toHaveBeenCalledWith('upload');
    });

    it('calls onNavigate with "analytics" when Analytics is clicked', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      fireEvent.click(screen.getByText('Analytics'));
      expect(mockOnNavigate).toHaveBeenCalledWith('analytics');
    });

    it('calls onNavigate with "history" when History is clicked', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      fireEvent.click(screen.getByText('History'));
      expect(mockOnNavigate).toHaveBeenCalledWith('history');
    });

    it('calls onNavigate with "guardrails" when Guardrails is clicked', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      fireEvent.click(screen.getByText('Guardrails'));
      expect(mockOnNavigate).toHaveBeenCalledWith('guardrails');
    });
  });

  describe('Collapse behavior', () => {
    it('hides nav labels when collapsed', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      const buttons = screen.getAllByRole('button');
      const collapseButton = buttons[buttons.length - 1];
      fireEvent.click(collapseButton);
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
    });

    it('hides brand name when collapsed', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      const buttons = screen.getAllByRole('button');
      const collapseButton = buttons[buttons.length - 1];
      fireEvent.click(collapseButton);
      expect(screen.queryByText('ConvoGuard')).not.toBeInTheDocument();
    });

    it('re-shows nav labels when expanded again', () => {
      render(<Sidebar currentView="dashboard" onNavigate={mockOnNavigate} />);
      const buttons = screen.getAllByRole('button');
      const collapseButton = buttons[buttons.length - 1];
      fireEvent.click(collapseButton);
      fireEvent.click(collapseButton);
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
    });
  });
});

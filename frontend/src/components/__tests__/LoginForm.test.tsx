import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginForm from '../LoginForm';
import { useAuth } from '../../context/AuthContext';

jest.mock('../../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;

describe('LoginForm', () => {
  const mockLogin = jest.fn();
  const mockOnLoginSuccess = jest.fn();
  const mockOnSwitchToSignUp = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      login: mockLogin,
      isLoading: false,
      error: null,
    });
  });

  describe('Rendering', () => {
    it('renders the Sign In heading', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByText('Sign In to Your Account')).toBeInTheDocument();
    });

    it('renders the Agent Response brand header', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByText('Agent Response')).toBeInTheDocument();
    });

    it('renders username input', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByLabelText(/Username/)).toBeInTheDocument();
    });

    it('renders password input', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByLabelText(/Password/)).toBeInTheDocument();
    });

    it('renders Sign In button', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    it('renders Sign Up link', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByText('Sign Up')).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('shows "Signing In..." when isLoading is true', () => {
      mockUseAuth.mockReturnValue({ login: mockLogin, isLoading: true, error: null });
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByText('Signing In...')).toBeInTheDocument();
    });

    it('disables the submit button when isLoading is true', () => {
      mockUseAuth.mockReturnValue({ login: mockLogin, isLoading: true, error: null });
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByRole('button', { name: 'Signing In...' })).toBeDisabled();
    });
  });

  describe('Error display', () => {
    it('shows error message from auth context', () => {
      mockUseAuth.mockReturnValue({ login: mockLogin, isLoading: false, error: 'Invalid credentials' });
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });

    it('does not show error container when error is null', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      expect(screen.queryByText('Invalid credentials')).not.toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('shows username required error when submitted empty', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);
      expect(screen.getByText('Username is required')).toBeInTheDocument();
    });

    it('shows password required error when submitted empty', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });

    it('does not call login when form is invalid', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);
      expect(mockLogin).not.toHaveBeenCalled();
    });

    it('clears username error when user types', async () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);
      expect(screen.getByText('Username is required')).toBeInTheDocument();

      await userEvent.type(screen.getByLabelText(/Username/), 'testuser');
      await waitFor(() => {
        expect(screen.queryByText('Username is required')).not.toBeInTheDocument();
      });
    });
  });

  describe('Form submission', () => {
    it('calls login with username and password on valid submit', async () => {
      mockLogin.mockResolvedValue(true);
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);

      await userEvent.type(screen.getByLabelText(/Username/), 'testuser');
      await userEvent.type(screen.getByLabelText(/Password/), 'password123');
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('testuser', 'password123');
      });
    });

    it('calls onLoginSuccess when login returns true', async () => {
      mockLogin.mockResolvedValue(true);
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);

      await userEvent.type(screen.getByLabelText(/Username/), 'testuser');
      await userEvent.type(screen.getByLabelText(/Password/), 'password123');
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

      await waitFor(() => {
        expect(mockOnLoginSuccess).toHaveBeenCalledTimes(1);
      });
    });

    it('does not call onLoginSuccess when login returns false', async () => {
      mockLogin.mockResolvedValue(false);
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} />);

      await userEvent.type(screen.getByLabelText(/Username/), 'testuser');
      await userEvent.type(screen.getByLabelText(/Password/), 'wrongpassword');
      fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

      await waitFor(() => {
        expect(mockOnLoginSuccess).not.toHaveBeenCalled();
      });
    });
  });

  describe('Navigation', () => {
    it('calls onSwitchToSignUp when Sign Up button is clicked', () => {
      render(<LoginForm onLoginSuccess={mockOnLoginSuccess} onSwitchToSignUp={mockOnSwitchToSignUp} />);
      fireEvent.click(screen.getByText('Sign Up'));
      expect(mockOnSwitchToSignUp).toHaveBeenCalledTimes(1);
    });
  });
});

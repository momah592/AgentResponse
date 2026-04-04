import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignUpForm from '../SignUpForm';
import { useAuth } from '../../context/AuthContext';

jest.mock('../../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.Mock;

describe('SignUpForm', () => {
  const mockSignup = jest.fn();
  const mockOnSignUpSuccess = jest.fn();
  const mockOnSwitchToLogin = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      signup: mockSignup,
      isLoading: false,
      error: null,
    });
  });

  describe('Rendering', () => {
    it('renders the Create Account heading', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByText('Create Your Account')).toBeInTheDocument();
    });

    it('renders the Agent Response brand header', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByText('Agent Response')).toBeInTheDocument();
    });

    it('renders username input', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByLabelText(/Username/)).toBeInTheDocument();
    });

    it('renders email input', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByLabelText(/Email Address/)).toBeInTheDocument();
    });

    it('renders password input', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByLabelText(/^Password \*/)).toBeInTheDocument();
    });

    it('renders confirm password input', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByLabelText(/Confirm Password/)).toBeInTheDocument();
    });

    it('renders Create Account button', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument();
    });

    it('renders Sign In link', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByText('Sign In')).toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('shows "Creating Account..." when isLoading is true', () => {
      mockUseAuth.mockReturnValue({ signup: mockSignup, isLoading: true, error: null });
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByText('Creating Account...')).toBeInTheDocument();
    });

    it('disables the submit button when isLoading is true', () => {
      mockUseAuth.mockReturnValue({ signup: mockSignup, isLoading: true, error: null });
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByRole('button', { name: 'Creating Account...' })).toBeDisabled();
    });
  });

  describe('Error display', () => {
    it('shows error message from auth context', () => {
      mockUseAuth.mockReturnValue({ signup: mockSignup, isLoading: false, error: 'Username already taken' });
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      expect(screen.getByText('Username already taken')).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('shows username required error on empty submit', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      expect(screen.getByText('Username is required')).toBeInTheDocument();
    });

    it('shows email required error on empty submit', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      expect(screen.getByText('Email is required')).toBeInTheDocument();
    });

    it('shows invalid email error for bad email format', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/Email Address/), 'notanemail');
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();
      });
    });

    it('shows password required error on empty submit', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });

    it('shows password length error for password < 8 characters', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'abc');
      await waitFor(() => {
        expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
      });
    });

    it('shows error when password has no number', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'NoNumbers!');
      await waitFor(() => {
        expect(screen.getByText('Password must contain at least one number')).toBeInTheDocument();
      });
    });

    it('shows error when password has no special character', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'NoSpecial1');
      await waitFor(() => {
        expect(screen.getByText(/Password must contain at least one special character/)).toBeInTheDocument();
      });
    });

    it('shows password meets requirements message for valid password', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'ValidPass1!');
      await waitFor(() => {
        expect(screen.getByText('✓ Password meets requirements')).toBeInTheDocument();
      });
    });

    it('shows confirm password required error', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
    });

    it('shows passwords do not match error', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'ValidPass1!');
      await userEvent.type(screen.getByLabelText(/Confirm Password/), 'DifferentPass1!');
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
      });
    });

    it('shows passwords match message when they match', async () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'ValidPass1!');
      await userEvent.type(screen.getByLabelText(/Confirm Password/), 'ValidPass1!');
      await waitFor(() => {
        expect(screen.getByText('✓ Passwords match')).toBeInTheDocument();
      });
    });

    it('does not call signup when form is invalid', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);
      expect(mockSignup).not.toHaveBeenCalled();
    });
  });

  describe('Successful submission', () => {
    it('calls signup with correct arguments on valid submit', async () => {
      mockSignup.mockResolvedValue(true);
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);

      await userEvent.type(screen.getByLabelText(/Username/), 'newuser');
      await userEvent.type(screen.getByLabelText(/Email Address/), 'user@example.com');
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'ValidPass1!');
      await userEvent.type(screen.getByLabelText(/Confirm Password/), 'ValidPass1!');
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);

      await waitFor(() => {
        expect(mockSignup).toHaveBeenCalledWith('newuser', 'user@example.com', 'ValidPass1!');
      });
    });

    it('calls onSignUpSuccess when signup returns true', async () => {
      mockSignup.mockResolvedValue(true);
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);

      await userEvent.type(screen.getByLabelText(/Username/), 'newuser');
      await userEvent.type(screen.getByLabelText(/Email Address/), 'user@example.com');
      await userEvent.type(screen.getByLabelText(/^Password \*/), 'ValidPass1!');
      await userEvent.type(screen.getByLabelText(/Confirm Password/), 'ValidPass1!');
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);

      await waitFor(() => {
        expect(mockOnSignUpSuccess).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Navigation', () => {
    it('calls onSwitchToLogin when Sign In link is clicked', () => {
      render(<SignUpForm onSignUpSuccess={mockOnSignUpSuccess} onSwitchToLogin={mockOnSwitchToLogin} />);
      fireEvent.click(screen.getByText('Sign In'));
      expect(mockOnSwitchToLogin).toHaveBeenCalledTimes(1);
    });
  });
});

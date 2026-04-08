import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const DOT_GRID_FONT: React.CSSProperties = {
  fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
};

const inputFocusHandlers = {
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.style.boxShadow = '0 0 0 2px #255BE3';
    e.target.style.borderColor = 'transparent';
  },
  onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.style.boxShadow = '';
    e.target.style.borderColor = '';
  },
};

const SignUpForm: React.FC<{ onSignUpSuccess: () => void; onSwitchToLogin: () => void }> = ({
  onSignUpSuccess,
  onSwitchToLogin,
}) => {
  const { signup, isLoading, error } = useAuth();
  const [formData, setFormData] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<{ username?: string; email?: string; password?: string; confirmPassword?: string }>({});

  const validatePassword = (password: string): string | null => {
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters';
    if (!/\d/.test(password)) return 'Password must contain at least one number';
    if (!/[!@#$%^&*()_+\-=\]{};':"\\|,.<>?]/.test(password)) return 'Password must contain at least one special character (!@#$%^&* etc.)';
    return null;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) setErrors(prev => ({ ...prev, [name]: '' }));
    if (name === 'password') {
      const passwordError = validatePassword(value);
      setErrors(prev => ({ ...prev, password: passwordError ?? '' }));
    }
  };

  const validate = () => {
    const newErrors: { username?: string; email?: string; password?: string; confirmPassword?: string } = {};
    if (!formData.username.trim()) newErrors.username = 'Username is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Please enter a valid email';
    const passwordError = validatePassword(formData.password);
    if (passwordError) newErrors.password = passwordError;
    if (!formData.confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
    else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      const success = await signup(formData.username, formData.email, formData.password);
      if (success) onSignUpSuccess();
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-colors dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400 ${
      hasError
        ? 'border-red-400 bg-red-50 dark:border-red-500 dark:bg-red-900/20'
        : 'border-gray-200 bg-white dark:border-gray-600'
    }`;

  const errorIcon = (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
  );

  const checkIcon = (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
  );

  return (
    <div className="dot-grid-bg min-h-screen flex flex-col items-center justify-center p-4" style={DOT_GRID_FONT}>
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-8">
          {/* Logo Header */}
          <div className="flex items-center justify-center gap-2.5 mb-8">
            <div className="w-10 h-10 rounded-lg bg-brand-blue flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <span className="text-brand-blue font-bold text-xl tracking-tight">ConvoGuard</span>
          </div>

          {/* Form Content */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Create your account</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Get started with ConvoGuard today</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username Field */}
            <div>
              <label htmlFor="username" className="block text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide mb-2">
                Username
              </label>
              <input
                type="text" id="username" name="username"
                value={formData.username} onChange={handleChange}
                {...inputFocusHandlers}
                className={inputClass(!!errors.username)}
                placeholder="Choose a username"
              />
              {errors.username && (
                <p className="mt-1.5 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                  {errorIcon} {errors.username}
                </p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide mb-2">
                Email Address
              </label>
              <input
                type="email" id="email" name="email"
                value={formData.email} onChange={handleChange}
                {...inputFocusHandlers}
                className={inputClass(!!errors.email)}
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="mt-1.5 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                  {errorIcon} {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide mb-2">
                Password
              </label>
              <input
                type="password" id="password" name="password"
                value={formData.password} onChange={handleChange}
                {...inputFocusHandlers}
                className={inputClass(!!errors.password)}
                placeholder="At least 8 characters"
              />
              {errors.password && (
                <p className="mt-1.5 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                  {errorIcon} {errors.password}
                </p>
              )}
              {formData.password && !errors.password && (
                <p className="mt-1.5 text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                  {checkIcon} Password meets requirements
                </p>
              )}
            </div>

            {/* Confirm Password Field */}
            <div>
              <label htmlFor="confirmPassword" className="block text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide mb-2">
                Confirm Password
              </label>
              <input
                type="password" id="confirmPassword" name="confirmPassword"
                value={formData.confirmPassword} onChange={handleChange}
                {...inputFocusHandlers}
                className={inputClass(!!errors.confirmPassword)}
                placeholder="Re-enter your password"
              />
              {errors.confirmPassword && (
                <p className="mt-1.5 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
                  {errorIcon} {errors.confirmPassword}
                </p>
              )}
              {formData.confirmPassword && formData.password === formData.confirmPassword && !errors.confirmPassword && (
                <p className="mt-1.5 text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                  {checkIcon} Passwords match
                </p>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg flex items-start gap-2">
                <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Create Account Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-blue text-white py-2.5 px-4 rounded-lg hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-opacity font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating Account...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          {/* Sign In Link */}
          <div className="mt-8 text-center border-t border-gray-100 dark:border-gray-700 pt-6">
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Already have an account?{' '}
              <button
                onClick={onSwitchToLogin}
                className="text-brand-blue hover:opacity-80 font-semibold transition-opacity"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>

        {/* Trusted-by strip */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="text-xs text-gray-400 uppercase tracking-widest">Trusted by</span>
          <span
            className="text-sm font-bold tracking-wide px-3 py-1 rounded"
            style={{ color: '#003B70', backgroundColor: '#e8f0fb' }}
          >
            Citibank
          </span>
        </div>
      </div>
    </div>
  );
};

export default SignUpForm;
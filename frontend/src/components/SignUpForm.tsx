import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const DOT_GRID: React.CSSProperties = {
  backgroundImage: 'radial-gradient(circle, #cbd5e1 1.2px, transparent 1.2px)',
  backgroundSize: '22px 22px',
  backgroundColor: '#f1f5f9',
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
    if (!/[!@#$%^&*()_+\-=\]{};':"\\|,.<>?]/.test(password)) return 'Password must contain at least one special character';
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
    const newErrors: typeof errors = {};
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4" style={DOT_GRID}>
      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-8">
        {/* Logo */}
        <div className="mb-8 pb-6 border-b border-gray-100">
          <span
            className="text-white text-xl font-bold px-3 py-1 rounded"
            style={{ backgroundColor: '#255BE3', fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}
          >
            ConvoGuard
          </span>
        </div>

        <h2 className="text-2xl font-bold mb-6 text-gray-800" style={{ fontWeight: 700 }}>
          Create your account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">Username *</label>
            <input
              type="text" id="username" name="username"
              value={formData.username} onChange={handleChange}
              {...inputFocusHandlers}
              className={`w-full px-4 py-2 border rounded-md outline-none transition-all ${errors.username ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="Username"
            />
            {errors.username && <p className="mt-1 text-sm text-red-600">{errors.username}</p>}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email address *</label>
            <input
              type="email" id="email" name="email"
              value={formData.email} onChange={handleChange}
              {...inputFocusHandlers}
              className={`w-full px-4 py-2 border rounded-md outline-none transition-all ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="you@example.com"
            />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
            <input
              type="password" id="password" name="password"
              value={formData.password} onChange={handleChange}
              {...inputFocusHandlers}
              className={`w-full px-4 py-2 border rounded-md outline-none transition-all ${errors.password ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="At least 8 characters"
            />
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
            {formData.password && !errors.password && (
              <p className="mt-1 text-sm text-green-600">✓ Password meets requirements</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">Confirm password *</label>
            <input
              type="password" id="confirmPassword" name="confirmPassword"
              value={formData.confirmPassword} onChange={handleChange}
              {...inputFocusHandlers}
              className={`w-full px-4 py-2 border rounded-md outline-none transition-all ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="Re-enter your password"
            />
            {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
            {formData.confirmPassword && formData.password === formData.confirmPassword && !errors.confirmPassword && (
              <p className="mt-1 text-sm text-green-600">✓ Passwords match</p>
            )}
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full text-white py-2.5 px-4 rounded-md font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#255BE3' }}
              onMouseEnter={e => { if (!isLoading) (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#1E4FCC'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = '#255BE3'; }}
            >
              {isLoading ? 'Creating account…' : 'Create Account'}
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              <p className="text-sm">{error}</p>
            </div>
          )}
        </form>

        <div className="mt-6 pt-6 border-t border-gray-100 text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <button
              onClick={onSwitchToLogin}
              className="font-semibold transition-colors"
              style={{ color: 'var(--brand-text)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#1E4FCC'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--brand-text)'; }}
            >
              Sign In
            </button>
          </p>
        </div>
      </div>

      {/* Trusted-by strip */}
      <div className="mt-6 flex items-center gap-3">
        <span className="text-xs text-gray-400 uppercase tracking-widest">Trusted by</span>
        <span
          className="text-sm font-bold tracking-wide px-3 py-1 rounded"
          style={{ color: '#003B70', backgroundColor: '#e8f0fb', fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}
        >
          Citibank
        </span>
      </div>
    </div>
  );
};

export default SignUpForm;
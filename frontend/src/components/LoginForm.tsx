import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const DOT_GRID: React.CSSProperties = {
  backgroundImage: 'radial-gradient(circle, #cbd5e1 1.2px, transparent 1.2px)',
  backgroundSize: '22px 22px',
  backgroundColor: '#f1f5f9',
  fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
};

const LoginForm: React.FC<{
  onLoginSuccess: () => void;
  onSwitchToSignUp?: () => void;
}> = ({ onLoginSuccess, onSwitchToSignUp }) => {
  const { login, isLoading, error } = useAuth();
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: { username?: string; password?: string } = {};
    if (!formData.username.trim()) newErrors.username = 'Username is required';
    if (!formData.password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      const success = await login(formData.username, formData.password);
      if (success) onLoginSuccess();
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
          Sign in to your account
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
              Username *
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-md transition-all outline-none focus:ring-2 focus:border-transparent ${
                errors.username ? 'border-red-500' : 'border-gray-300'
              }`}
              style={{ '--tw-ring-color': '#255BE3' } as React.CSSProperties}
              onFocus={e => { e.target.style.boxShadow = '0 0 0 2px #255BE3'; e.target.style.borderColor = 'transparent'; }}
              onBlur={e => { e.target.style.boxShadow = ''; e.target.style.borderColor = ''; }}
              placeholder="Enter your username"
            />
            {errors.username && <p className="mt-1 text-sm text-red-600">{errors.username}</p>}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password *
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-md transition-all outline-none ${
                errors.password ? 'border-red-500' : 'border-gray-300'
              }`}
              onFocus={e => { e.target.style.boxShadow = '0 0 0 2px #255BE3'; e.target.style.borderColor = 'transparent'; }}
              onBlur={e => { e.target.style.boxShadow = ''; e.target.style.borderColor = ''; }}
              placeholder="Enter your password"
            />
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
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
              {isLoading ? 'Signing in…' : 'Sign In'}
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
            Don't have an account?{' '}
            <button
              onClick={e => { e.preventDefault(); onSwitchToSignUp?.(); }}
              className="font-semibold transition-colors"
              style={{ color: 'var(--brand-text)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#1E4FCC'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--brand-text)'; }}
            >
              Sign Up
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

export default LoginForm;
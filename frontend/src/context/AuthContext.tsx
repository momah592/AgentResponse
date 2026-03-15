import React, { createContext, useContext, useState, useEffect } from 'react';
import * as authService from '../services/authService';

// Types
export interface User {
  id: string;
  username: string;
  email: string;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  signup: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  error: string | null;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider component
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is logged in on app load
  useEffect(() => {
    const checkAuth = async () => {
      setIsLoading(true);
      const result = await authService.verifyUser();
      
      if (result.success && result.user) {
        setUser(result.user);
        setError(null);
      } else {
        setUser(null);
        authService.logout();
      }
      
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  // LOGIN function
  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    const result = await authService.login(username, password);
    
    if (result.success && result.user) {
      setUser(result.user);
      setIsLoading(false);
      return true;
    } else {
      setError(result.error || 'Login failed');
      setIsLoading(false);
      return false;
    }
  };

  // SIGNUP function
  const signup = async (
    username: string,
    email: string,
    password: string
  ): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    const result = await authService.signup(username, email, password);
    
    if (result.success && result.user) {
      setUser(result.user);
      setIsLoading(false);
      return true;
    } else {
      setError(result.error || 'Signup failed');
      setIsLoading(false);
      return false;
    }
  };

  // LOGOUT function
  const logout = () => {
    setUser(null);
    setError(null);
    authService.logout();
  };

  const value: AuthContextType = {
    user,
    isLoggedIn: !!user,
    isLoading,
    login,
    signup,
    logout,
    error,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

//  auth hook for easy access to context
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
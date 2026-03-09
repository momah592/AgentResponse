// API base URL (change based on environment)
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1';

// Types
export interface User {
  id: string;
  username: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  token?: string;
  error?: string;
}

// SIGNUP - Create  a new account
export async function signup(
  username: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        email,
        password,
      }),
    });

    const data: AuthResponse = await response.json();

    if (response.ok && data.token) {
      // Save token to localStorage
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      return data;
    } else {
      return {
        success: false,
        error: data.error || 'Signup failed',
      };
    }
  } catch (error) {
    return {
      success: false,
      error: 'Network error during signup',
    };
  }
}

//  LOGIN - Sign in with existing account
export async function login(
  username: string,
  password: string
): Promise<AuthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        password,
      }),
    });

    const data: AuthResponse = await response.json();

    if (response.ok && data.token) {
      // Save token to localStorage
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      return data;
    } else {
      return {
        success: false,
        error: data.error || 'Login failed',
      };
    }
  } catch (error) {
    return {
      success: false,
      error: 'Network error during login',
    };
  }
}


export async function verifyUser(): Promise<AuthResponse> {
  try {
    const token = localStorage.getItem('auth_token');

    if (!token) {
      return {
        success: false,
        error: 'No token found',
      };
    }

    const response = await fetch(`${API_BASE_URL}/auth/verify`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    const data: AuthResponse = await response.json();

    if (response.ok) {
      return data;
    } else {
      // Token expired or invalid - clear storage
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      return {
        success: false,
        error: 'Token invalid or expired',
      };
    }
  } catch (error) {
    return {
      success: false,
      error: 'Network error during verification',
    };
  }
}


export function logout(): void {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');
}


export function getStoredUser(): User | null {
  const userJson = localStorage.getItem('user');
  if (!userJson) return null;
  
  try {
    return JSON.parse(userJson);
  } catch {
    return null;
  }
}


export function getToken(): string | null {
  return localStorage.getItem('auth_token');
}
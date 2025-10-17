"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@physio-ai/types';

interface AuthResult {
  success: boolean;
  error?: string;
  user?: User;
  token?: string;
  refreshToken?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshAuth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!token;

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem('auth_token');
        const storedRefreshToken = localStorage.getItem('refresh_token');
        const storedUser = localStorage.getItem('user');

        if (storedToken && storedUser) {
          // Validate token is still valid by checking expiration
          try {
            const payload = JSON.parse(atob(storedToken.split('.')[1]));
            const isExpired = payload.exp * 1000 < Date.now();

            if (isExpired) {
              // Clear expired tokens
              localStorage.removeItem('auth_token');
              localStorage.removeItem('refresh_token');
              localStorage.removeItem('user');
            } else {
              setToken(storedToken);
              setRefreshToken(storedRefreshToken);
              setUser(JSON.parse(storedUser));
            }
          } catch (tokenError) {
            // Invalid token format, clear it
            localStorage.removeItem('auth_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user');
          }
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        // Clear invalid stored data
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/graphql';
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation Authenticate($email: String!, $password: String!) {
              authenticate(email: $email, password: $password) {
                user {
                  id
                  email
                  name
                  primaryRole
                  organizationId
                  mfaEnabled
                  lastLogin
                  createdAt
                }
                token
                refreshToken
                expiresIn
              }
            }
          `,
          variables: { email, password },
        }),
      });

      // Check for network errors first
      if (!response.ok) {
        throw new Error(`Network error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();

      if (result.errors) {
        console.error('Authentication error:', result.errors);
        // Check if it's a network/connection error
        if (result.errors.some((error: any) =>
          error.message.includes('fetch') ||
          error.message.includes('network') ||
          error.message.includes('connection')
        )) {
          return { success: false, error: 'Unable to connect to server. Please check your connection and try again.' };
        }
        return { success: false, error: 'Invalid email or password. Please try again.' };
      }

      const authResult: AuthResult = result.data.authenticate;

      // Store auth data
      setUser(authResult.user || null);
      setToken(authResult.token || null);
      setRefreshToken(authResult.refreshToken || null);

      // Persist to localStorage
      if (authResult.token) {
        localStorage.setItem('auth_token', authResult.token);
      }
      if (authResult.refreshToken) {
        localStorage.setItem('refresh_token', authResult.refreshToken);
      }
      if (authResult.user) {
        localStorage.setItem('user', JSON.stringify(authResult.user));
      }

      return { success: true };
    } catch (error) {
      console.error('Login failed:', error);
      // Check if it's a network error
      if (error instanceof TypeError && error.message.includes('fetch')) {
        return { success: false, error: 'Unable to connect to server. Please check your connection and try again.' };
      }
      return { success: false, error: 'An unexpected error occurred. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Call logout mutation if we have a token
      if (token) {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/graphql';
        await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `
              mutation Logout($token: String!) {
                logout(token: $token)
              }
            `,
            variables: { token },
          }),
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear auth state regardless of API call success
      setUser(null);
      setToken(null);
      setRefreshToken(null);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
  };

  const refreshAuth = async (): Promise<boolean> => {
    if (!refreshToken) return false;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/graphql';
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `
            mutation RefreshToken($refreshToken: String!) {
              refreshToken(refreshToken: $refreshToken) {
                user {
                  id
                  email
                  name
                  primaryRole
                  organizationId
                  mfaEnabled
                  lastLogin
                  createdAt
                }
                token
                refreshToken
                expiresIn
              }
            }
          `,
          variables: { refreshToken },
        }),
      });

      const result = await response.json();

      if (result.errors) {
        console.error('Token refresh error:', result.errors);
        return false;
      }

      const authResult: AuthResult = result.data.refreshToken;

      // Update auth data
      setUser(authResult.user || null);
      setToken(authResult.token || null);
      setRefreshToken(authResult.refreshToken || null);

      // Persist to localStorage
      if (authResult.token) {
        localStorage.setItem('auth_token', authResult.token);
      }
      if (authResult.refreshToken) {
        localStorage.setItem('refresh_token', authResult.refreshToken);
      }
      if (authResult.user) {
        localStorage.setItem('user', JSON.stringify(authResult.user));
      }

      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  };

  const value: AuthContextType = {
    user,
    token,
    refreshToken,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

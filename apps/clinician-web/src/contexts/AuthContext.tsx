"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@physio-ai/types';
import { useMutation } from '@apollo/client';
import { toast } from 'sonner';
import {
  AUTHENTICATE_MUTATION,
  REFRESH_TOKEN_MUTATION,
  LOGOUT_MUTATION,
} from '../lib/graphql-queries';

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

  // Apollo mutations
  const [authenticateMutation] = useMutation(AUTHENTICATE_MUTATION);
  const [refreshTokenMutation] = useMutation(REFRESH_TOKEN_MUTATION);
  const [logoutMutation] = useMutation(LOGOUT_MUTATION);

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

      // Use Apollo Client mutation
      const { data, errors } = await authenticateMutation({
        variables: { email, password },
      });

      if (errors) {
        console.error('Authentication error:', errors);
        return { success: false, error: 'Invalid email or password. Please try again.' };
      }

      if (!data?.authenticate) {
        return { success: false, error: 'Authentication failed. Please try again.' };
      }

      const authResult = data.authenticate;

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

      // Show welcome toast
      const userName = authResult.user?.name || authResult.user?.email || 'User';
      toast.success(`Welcome back, ${userName}!`);

      return { success: true };
    } catch (error: any) {
      console.error('Login failed:', error);

      // Handle Apollo Client errors
      if (error.networkError) {
        toast.error('Unable to connect to server. Please check your connection.');
        return { success: false, error: 'Unable to connect to server. Please check your connection and try again.' };
      }

      if (error.graphQLErrors?.length > 0) {
        toast.error('Invalid email or password');
        return { success: false, error: error.graphQLErrors[0].message || 'Invalid email or password.' };
      }

      toast.error('An unexpected error occurred');
      return { success: false, error: 'An unexpected error occurred. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Call logout mutation if we have a token
      if (token) {
        await logoutMutation();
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
      toast.success('You have been logged out');
    }
  };

  const refreshAuth = async (): Promise<boolean> => {
    if (!refreshToken) return false;

    try {
      // Use Apollo Client mutation
      const { data, errors } = await refreshTokenMutation({
        variables: { refreshToken },
      });

      if (errors || !data?.refreshToken) {
        console.error('Token refresh error:', errors);
        return false;
      }

      const authResult = data.refreshToken;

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

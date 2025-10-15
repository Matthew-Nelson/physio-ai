"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, AuthResult } from '@physio-ai/types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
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
          setToken(storedToken);
          setRefreshToken(storedRefreshToken);
          setUser(JSON.parse(storedUser));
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

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setIsLoading(true);

      const response = await fetch('http://localhost:4000/graphql', {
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
                  role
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

      const result = await response.json();

      if (result.errors) {
        console.error('Authentication error:', result.errors);
        return false;
      }

      const authResult: AuthResult = result.data.authenticate;

      // Store auth data
      setUser(authResult.user);
      setToken(authResult.token);
      setRefreshToken(authResult.refreshToken);

      // Persist to localStorage
      localStorage.setItem('auth_token', authResult.token);
      localStorage.setItem('refresh_token', authResult.refreshToken);
      localStorage.setItem('user', JSON.stringify(authResult.user));

      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Call logout mutation if we have a token
      if (token) {
        await fetch('http://localhost:4000/graphql', {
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
      const response = await fetch('http://localhost:4000/graphql', {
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
                  role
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
      setUser(authResult.user);
      setToken(authResult.token);
      setRefreshToken(authResult.refreshToken);

      // Persist to localStorage
      localStorage.setItem('auth_token', authResult.token);
      localStorage.setItem('refresh_token', authResult.refreshToken);
      localStorage.setItem('user', JSON.stringify(authResult.user));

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

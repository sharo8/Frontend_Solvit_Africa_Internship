import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import { usersApi } from '../api/endpoints';
import type { AuthResponse, User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<{ requiresOtp: boolean; email: string }>;
  verifyOtp: (email: string, otp: string) => Promise<AuthResponse>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: localStorage.getItem('accessToken'),
    loading: true,
  });

  const refreshUser = useCallback(async () => {
    const t = localStorage.getItem('accessToken');
    if (!t) return setState((s) => ({ ...s, user: null, loading: false }));
    try {
      const { data } = await usersApi.me();
      setState((s) => ({ ...s, user: data, token: t }));
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setState({ user: null, token: null, loading: false });
    }
  }, []);

  useEffect(() => {
    if (!state.token) return setState((s) => ({ ...s, loading: false }));
    refreshUser().finally(() => setState((s) => ({ ...s, loading: false })));
  }, [state.token, refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    return { requiresOtp: data.requiresOtp, email: data.email };
  }, []);

  const verifyOtp = useCallback(async (email: string, otp: string) => {
    const { data } = await authApi.verifyOtp(email, otp);
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    const user: User = {
      id: data.userId,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
      emailVerified: data.emailVerified,
      profileCompleted: data.profileCompleted,
      active: true,
    };
    setState({ user, token: data.accessToken, loading: false });
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setState({ user: null, token: null, loading: false });
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    verifyOtp,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

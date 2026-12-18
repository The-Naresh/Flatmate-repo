'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getStoredToken, setStoredToken } from '@/lib/api';
import { ProfileCompletion, User } from '@/lib/types';

interface RegisterResult {
  requiresVerification?: boolean;
  email?: string;
  message?: string;
  devOtp?: string;
}

interface AuthContextValue {
  user: User | null;
  profileCompletion: ProfileCompletion | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    city?: string;
    minBudget?: number;
    maxBudget?: number;
  }) => Promise<RegisterResult>;
  verifyEmailOtp: (email: string, otp: string) => Promise<void>;
  resendEmailOtp: (email: string) => Promise<{ message: string; devOtp?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setAuthState: (user: User, completion?: ProfileCompletion) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profileCompletion, setProfileCompletion] = useState<ProfileCompletion | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfileCompletion(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: User; profileCompletion: ProfileCompletion }>('/api/auth/me');
      setUser(data.user);
      setProfileCompletion(data.profileCompletion);
    } catch {
      setStoredToken(null);
      setUser(null);
      setProfileCompletion(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: User; profileCompletion: ProfileCompletion }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    setStoredToken(data.token);
    setUser(data.user);
    setProfileCompletion(data.profileCompletion);
    router.push('/dashboard');
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    city?: string;
    minBudget?: number;
    maxBudget?: number;
  }): Promise<RegisterResult> => {
    const data = await apiFetch<
      RegisterResult & { token?: string; user?: User; profileCompletion?: ProfileCompletion }
    >('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (data.token && data.user) {
      setStoredToken(data.token);
      setUser(data.user);
      if (data.profileCompletion) setProfileCompletion(data.profileCompletion);
      router.push('/dashboard');
    }
    return data;
  };

  const verifyEmailOtp = async (email: string, otp: string) => {
    const data = await apiFetch<{ token: string; user: User; profileCompletion: ProfileCompletion }>(
      '/api/auth/verify-email',
      {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      }
    );
    setStoredToken(data.token);
    setUser(data.user);
    setProfileCompletion(data.profileCompletion);
    router.push('/dashboard');
  };

  const resendEmailOtp = async (email: string) => {
    return apiFetch<{ message: string; devOtp?: string }>('/api/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setProfileCompletion(null);
    router.push('/login');
  };

  const setAuthState = (nextUser: User, completion?: ProfileCompletion) => {
    setUser(nextUser);
    if (completion) setProfileCompletion(completion);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profileCompletion,
        loading,
        login,
        register,
        verifyEmailOtp,
        resendEmailOtp,
        logout,
        refreshUser,
        setAuthState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

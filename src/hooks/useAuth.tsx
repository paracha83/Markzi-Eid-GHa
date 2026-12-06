import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { madrasaApi } from '../services/api';
import type { AppRole, UserProfile } from '../types/database';

interface AuthContextValue {
  user: UserProfile | null;
  authEmail: string | null;
  loading: boolean;
  configured: boolean;
  inactiveMessage: string | null;
  login: (email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateCurrentUser: (user: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [inactiveMessage, setInactiveMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    const syncSession = async () => {
      try {
        const res = await madrasaApi.getCurrentSessionProfile();
        if (!active) return;
        setUser(res.user);
        setAuthEmail(res.email);
        setInactiveMessage(res.inactiveMessage);
      } catch {
        if (!active) return;
        setUser(null);
        setAuthEmail(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void syncSession();

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void syncSession();
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setInactiveMessage(null);
    try {
      const { user: loggedIn, email: resolvedEmail } = await madrasaApi.login(email, password);
      setUser(loggedIn);
      setAuthEmail(resolvedEmail);
      return loggedIn;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await madrasaApi.signOut();
    setUser(null);
    setAuthEmail(null);
    setInactiveMessage(null);
  }, []);

  const updateCurrentUser = useCallback((updated: UserProfile) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authEmail,
        loading,
        configured,
        inactiveMessage,
        login,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function getRoleUrduLabel(role: AppRole): string {
  if (role === 'admin') return 'Mohtamim';
  if (role === 'teacher') return 'Ustad';
  return 'Muhasib';
}

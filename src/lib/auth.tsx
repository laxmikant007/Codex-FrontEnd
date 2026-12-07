import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, type AuthUser } from './api';
import { setToken, clearToken, getToken } from './session';

export const GOOGLE_CLIENT_ID = (import.meta.env['VITE_GOOGLE_CLIENT_ID'] as string | undefined) ?? '';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signInWithIdToken: (idToken: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Bootstrap: if we hold a token, confirm it with /auth/me.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.auth.me();
        if (alive) setUser(me);
      } catch {
        if (alive) setUser(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // A 401 anywhere ends the session.
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('codex:unauthorized', onUnauthorized);
    return () => window.removeEventListener('codex:unauthorized', onUnauthorized);
  }, []);

  const signInWithIdToken = useCallback(async (idToken: string) => {
    const { token, user: u } = await api.auth.google(idToken);
    setToken(token);
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signInWithIdToken, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

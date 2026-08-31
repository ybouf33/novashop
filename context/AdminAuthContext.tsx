'use client';

/**
 * Demo-only admin authentication. There is no backend: credentials are checked
 * against a hard-coded list and the "session" is a `localStorage` entry. It
 * gates the admin UI so the panel behaves realistically — it is not a security
 * boundary, and every admin page is still client-rendered demo data.
 *
 * Deliberately does not import `lib/admin/data.ts`: this provider is mounted by
 * `app/admin/layout.tsx` only, keeping admin data out of the public bundle.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface AdminSession {
  email: string;
  name: string;
  role: string;
  initials: string;
  signedInAt: string;
}

export interface SignInResult {
  ok: boolean;
  error?: string;
}

interface AdminAuthContextType {
  user: AdminSession | null;
  /** True until the stored session has been read; the guard waits on this. */
  isLoading: boolean;
  signIn: (email: string, password: string, remember?: boolean) => Promise<SignInResult>;
  signOut: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/admin/me', { cache: 'no-store' });
      const data = await response.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refresh().finally(() => setIsLoading(false));
  }, [refresh]);

  const signIn = useCallback(
    async (email: string, password: string, remember = true): Promise<SignInResult> => {
      try {
        const res = await fetch('/api/auth/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, remember }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Sign in failed.' };
        }
        setUser(data.user);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: 'An unexpected error occurred.' };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/auth/admin/logout', { method: 'POST' });
      setUser(null);
      window.location.href = '/admin/login';
    } catch {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, isLoading, signIn, signOut }), [user, isLoading, signIn, signOut]);

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}

'use client';

/**
 * Shopper authentication, backed by the SQLite database.
 *
 * Every operation goes through `app/api/auth/*`: passwords are scrypt-hashed in
 * `lib/db/password.ts`, sessions are rows in the `sessions` table, and the token
 * lives in an httpOnly cookie the client cannot read. That means the session
 * survives a reload, works across tabs, and cannot be forged from devtools.
 *
 * Deliberately separate from `AdminAuthContext`: a customer session must never
 * unlock the admin panel. The admin side is still a client-side demo guard.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';

export interface CustomerSession {
  id: number;
  email: string;
  name: string;
  initials: string;
  avatar?: string;
  phone: string;
  tier: string;
  orders: number;
  spent: number;
  joinedAt: string;
  isVerified: boolean;
}

export interface AuthResult {
  ok: boolean;
  needsVerification?: boolean;
  verificationEmailSent?: boolean;
  error?: string;
  /** Set on field-level failures so the form can highlight the right input. */
  field?: 'email' | 'password' | 'name' | 'phone';
}

interface CustomerAuthContextType {
  user: CustomerSession | null;
  /** True until the cookie session has been checked, so guards do not flash. */
  isLoading: boolean;
  /** True during sign-out transition to prevent layout flashes. */
  isSigningOut: boolean;
  /** True during sign-in transition to prevent layout flashes. */
  isSigningIn: boolean;
  signIn: (email: string, password: string, remember?: boolean) => Promise<AuthResult>;
  signUp: (
    name: string,
    email: string,
    password: string,
    phone?: string,
    avatar?: string,
    address?: {
      address: string;
      city: string;
      country?: string;
      zip?: string;
      label?: string;
    }
  ) => Promise<AuthResult>;
  updateProfile: (data: { name?: string; phone?: string; avatar?: string }) => Promise<AuthResult>;
  requestReset: (email: string) => Promise<AuthResult>;
  signOut: () => void;
  /** Re-reads the session from the server, e.g. after placing an order. */
  refresh: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

interface ApiResponse {
  ok?: boolean;
  needsVerification?: boolean;
  verificationEmailSent?: boolean;
  user?: CustomerSession | null;
  error?: string;
  field?: string;
}

/** Narrow the API's `field` string to the union the forms understand. */
function fieldOf(value: unknown): AuthResult['field'] {
  return value === 'email' || value === 'password' || value === 'name' || value === 'phone'
    ? value
    : undefined;
}

async function post(path: string, body: unknown): Promise<ApiResponse> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return (await response.json()) as ApiResponse;
  } catch {
    // Network or JSON failure — surface it as a normal form error.
    return { ok: false, error: 'Could not reach the server. Check your connection.' };
  }
}

export function CustomerAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CustomerSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const router = useRouter();

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = (await response.json()) as ApiResponse;
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refresh().finally(() => setIsLoading(false));
  }, [refresh]);

  const signIn = useCallback(
    async (email: string, password: string, remember = true): Promise<AuthResult> => {
      setIsSigningIn(true);
      try {
        const data = await post('/api/auth/login', { email, password, remember });
        if (!data.ok || !data.user) {
          setIsSigningIn(false);
          return {
            ok: false,
            error: data.error ?? 'Sign in failed.',
            field: fieldOf(data.field),
          };
        }
        setUser(data.user);
        return { ok: true };
      } catch {
        setIsSigningIn(false);
        return { ok: false, error: 'An unexpected error occurred.' };
      }
    },
    []
  );

  const signUp = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      phone?: string,
      avatar?: string,
      address?: {
        address: string;
        city: string;
        country?: string;
        zip?: string;
        label?: string;
      }
    ): Promise<AuthResult> => {
      setIsSigningIn(true);
      try {
        const data = await post('/api/auth/register', { name, email, password, phone, avatar, address });
        if (data.ok && data.needsVerification) {
          setIsSigningIn(false);
          return { ok: true, needsVerification: true, verificationEmailSent: data.verificationEmailSent };
        }
        if (!data.ok || !data.user) {
          setIsSigningIn(false);
          return {
            ok: false,
            error: data.error ?? 'Could not create the account.',
            field: fieldOf(data.field),
          };
        }
        setUser(data.user);
        return { ok: true };
      } catch {
        setIsSigningIn(false);
        return { ok: false, error: 'An unexpected error occurred.' };
      }
    },
    []
  );

  const updateProfile = useCallback(
    async (data: { name?: string; phone?: string; avatar?: string }): Promise<AuthResult> => {
      try {
        const response = await fetch('/api/auth/me', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        const resData = (await response.json()) as ApiResponse;
        if (!response.ok || !resData.ok || !resData.user) {
          return { ok: false, error: resData.error ?? 'Could not update profile.' };
        }
        setUser(resData.user);
        return { ok: true };
      } catch {
        return { ok: false, error: 'An unexpected error occurred.' };
      }
    },
    []
  );

  /**
   * Reports success even for unknown addresses: telling an anonymous visitor
   * whether an email is registered leaks account existence.
   */
  const requestReset = useCallback(async (email: string): Promise<AuthResult> => {
    if (!email.trim()) {
      return { ok: false, error: 'Enter the email address on your account.', field: 'email' };
    }
    await post('/api/auth/reset', { email });
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    // Prevent layout flashes by marking sign-out in progress
    setIsSigningOut(true);

    try {
      // 1. Drop the server session
      await fetch('/api/auth/logout', { method: 'POST' });

      // 2. Clear locally
      setUser(null);

      // 3. Force a hard navigation to home to ensure server components re-render correctly
      window.location.href = '/';
    } catch {
      setUser(null);
      setIsSigningOut(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isSigningOut,
      isSigningIn,
      signIn,
      signUp,
      updateProfile,
      requestReset,
      signOut,
      refresh,
    }),
    [user, isLoading, isSigningOut, isSigningIn, signIn, signUp, updateProfile, requestReset, signOut, refresh]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
}

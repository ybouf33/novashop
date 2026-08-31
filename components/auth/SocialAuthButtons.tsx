'use client';

import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useT } from '@/context/LocaleContext';

interface Providers {
  google: { clientId: string } | null;
  apple: { clientId: string } | null;
}

export function SocialAuthButtons() {
  const [providers, setProviders] = useState<Providers | null>(null);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const t = useT();

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/auth/providers');
        const data = await res.json();
        setProviders(data.providers);

        if (data.providers?.google) {
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.defer = true;
          document.head.appendChild(script);

          script.onload = () => {
            if (window.google) {
              window.google.accounts.id.initialize({
                client_id: data.providers.google.clientId,
                callback: handleGoogleResponse,
                auto_select: false,
                itp_support: true,
              });
              // Show One Tap prompt if possible
              window.google.accounts.id.prompt();
            }
          };
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const handleGoogleResponse = async (response: any) => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'google',
          credential: response.credential,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        window.location.href = '/profile';
      } else {
        alert(data.error || 'Google sign-in failed.');
        setAuthLoading(false);
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during Google sign-in.');
      setAuthLoading(false);
    }
  };

  const triggerGoogleLogin = () => {
    if (!window.google) {
      alert('Google Sign-In is still loading. Please try again.');
      return;
    }

    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: providers?.google?.clientId || '',
        scope: 'openid email profile',
        callback: (response: any) => {
          if (response.access_token) {
            void handleGoogleResponse({ credential: response.access_token });
          }
        },
        error_callback: (err: any) => {
          console.error('Google Auth Error:', err);
          alert('Google sign-in failed to initialize.');
        },
      });
      client.requestAccessToken();
    } catch (err) {
      console.error(err);
      // Fallback to One Tap if TokenClient fails
      window.google.accounts.id.prompt();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-slate-300" />
      </div>
    );
  }

  if (!providers || (!providers.google && !providers.apple)) {
    return null;
  }

  return (
    <div className="relative space-y-3 pb-6 border-b border-slate-100 mb-6">
      {authLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-[1px]">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        </div>
      )}

      <p className="text-center text-[11px] font-black uppercase tracking-widest text-slate-400">
        {t('auth.socialDivider')}
      </p>

      <div className={`grid gap-3 ${[providers?.google, providers?.apple].filter(Boolean).length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
        {providers.google && (
          <button
            type="button"
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-bold text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98]"
            onClick={triggerGoogleLogin}
            disabled={authLoading}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.18 1-.78 1.85-1.63 2.42v2.01h2.64c1.55-1.42 2.43-3.52 2.43-5.44z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-2.64-2.01c-.73.48-1.67.77-2.64.77-2.85 0-5.27-1.92-6.13-4.51H2.18v2.06A11.992 11.992 0 0012 23z"
                fill="#34A853"
              />
              <path
                d="M5.87 14.59c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V8.35H2.18C1.43 9.81 1 11.46 1 13.11s.43 3.3 1.18 4.76l3.69-2.28z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.03l3.69 2.28c.86-2.59 3.28-4.51 6.13-4.51z"
                fill="#EA4335"
              />
            </svg>
            Google
          </button>
        )}

        {providers.apple && (
          <button
            type="button"
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-black px-4 text-[13px] font-bold text-white transition-opacity hover:opacity-90 active:scale-[0.98]"
            onClick={() => alert('Apple login integration required. Service ID: ' + providers.apple?.clientId)}
            disabled={authLoading}
          >
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
              <path d="M17.05 20.28c-.96.95-2.04 1.72-3.32 1.72-1.25 0-1.72-.75-3.1-.75-1.42 0-1.95.73-3.14.73-1.28 0-2.48-.88-3.48-1.89-2.06-2.07-3.15-5.89-3.15-8.49 0-4.08 2.58-6.24 5.06-6.24 1.3 0 2.41.82 3.25.82.82 0 2.05-.9 3.51-.9 1.04 0 3.96.37 5.79 3.02-3.41 1.75-2.88 6.47.48 7.82-1.07 2.76-2.5 4.88-4.9 6.27l-.001.01s.001 0 0 0zM12.03 5.07c-.15-1.96 1.4-3.78 3.19-4.84.28 2.13-1.46 4.14-3.19 4.84z" />
            </svg>
            Apple
          </button>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { AuthField, AuthShell, authInputClass, authInputErrorClass } from '@/components/auth/AuthShell';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useToast } from '@/context/ToastContext';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';
import { SocialAuthButtons } from './SocialAuthButtons';

/** Where to land after signing in — set by guards that bounced you here. */
export function LoginView({ redirectTo = '/profile' }: { redirectTo?: string }) {
  const router = useRouter();
  const { signIn } = useCustomerAuth();
  const { addToast } = useToast();
  const t = useT();

  const highlights = [
    t('auth.highlight1'),
    t('auth.highlight2'),
    t('auth.highlight3'),
    t('auth.highlight4'),
  ];

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [reveal, setReveal] = useState(false);
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string; unverified?: boolean } | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);
    const result = await signIn(email, password, remember);
    setPending(false);

    if (!result.ok) {
      setError({
        message: result.error ?? t('auth.wrongCredentials'),
        field: result.field,
        unverified: (result as any).unverified
      });
      return;
    }

    addToast({ type: 'success', title: t('auth.signInSuccess'), subtitle: t('auth.signInSuccessBody') });

    // Force a hard navigation to ensure server components (HomeDashboard vs Marketing)
    // and layouts re-render correctly without double-loading or layout flashes.
    window.location.href = redirectTo;
  };

  const handleResend = async () => {
    if (resending || !email) return;
    setResending(true);
    try {
        const res = await fetch('/api/auth/register/resend-verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
        });
        if (res.ok) {
            addToast({ type: 'success', title: 'Email sent', subtitle: 'Check your inbox for the new link.' });
        } else {
            addToast({ type: 'info', title: 'Failed to send', subtitle: 'Could not resend the email.' });
        }
    } catch {
        addToast({ type: 'info', title: 'Error', subtitle: 'An unexpected error occurred.' });
    } finally {
        setResending(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      highlights={highlights}
      footer={
        <>
          {t('auth.noAccountYet')}{' '}
          <Link href="/register" className="font-bold text-purple-600 hover:text-purple-700">
            {t('auth.createAccount')}
          </Link>
        </>
      }
    >
      <SocialAuthButtons />

      <form onSubmit={submit} className="space-y-4" noValidate>
        <AuthField
          label={t('auth.email')}
          htmlFor="login-email"
          error={error?.field === 'email' ? error.message : undefined}
        >
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('auth.emailPlaceholder')}
            className={cn(authInputClass, error?.field === 'email' && authInputErrorClass)}
          />
        </AuthField>

        <AuthField
          label={t('auth.password')}
          htmlFor="login-password"
          error={error?.field === 'password' ? error.message : undefined}
          hint={
            <Link
              href="/forgot-password"
              className="text-[11.5px] font-bold text-purple-600 hover:text-purple-700"
            >
              {t('auth.forgotLink')}
            </Link>
          }
        >
          <div className="relative">
            <input
              id="login-password"
              type={reveal ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={cn(
                authInputClass,
                'pr-12',
                error?.field === 'password' && authInputErrorClass
              )}
            />
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              aria-label={reveal ? t('auth.hidePassword') : t('auth.showPassword')}
              className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600"
            >
              {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </AuthField>

        {error && !error.field && (
          <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 space-y-2">
            <p className="text-[12.5px] font-bold text-rose-700">
              {error.message}
            </p>
            {error.unverified && (
                <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending}
                    className="text-[11px] font-black uppercase tracking-wider text-rose-600 hover:text-rose-800 disabled:opacity-50 flex items-center gap-1.5"
                >
                    {resending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    Resend verification email
                </button>
            )}
          </div>
        )}

        <label className="flex items-center gap-2.5 text-[12.5px] font-medium text-slate-500">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
          />
          {t('auth.rememberLabel')}
        </label>

        <button
          type="submit"
          disabled={pending}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('auth.signingIn')}
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" />
              {t('auth.signIn')}
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-[11.5px] font-medium leading-relaxed text-slate-400">
        {t('auth.termsAgreement', {
          terms: (
            <Link href="/terms" className="font-bold text-slate-500 hover:text-purple-600">
              {t('auth.termsLink')}
            </Link>
          ) as any,
          privacy: (
            <Link href="/privacy" className="font-bold text-slate-500 hover:text-purple-600">
              {t('auth.privacyLink')}
            </Link>
          ) as any
        })}
      </p>
    </AuthShell>
  );
}

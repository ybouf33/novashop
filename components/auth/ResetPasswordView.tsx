'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, Lock, Eye, EyeOff } from 'lucide-react';
import {
  AuthField,
  AuthShell,
  authInputClass,
  authInputErrorClass,
} from '@/components/auth/AuthShell';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

export function ResetPasswordView() {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const highlights = [
    t('auth.resetHighlight1'),
    t('auth.resetHighlight2'),
    t('auth.resetHighlight3'),
    t('auth.resetHighlight4'),
  ];

  useEffect(() => {
    if (!token) {
      setError(t('auth.invalidTokenError'));
    }
  }, [token, t]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending || !token) return;

    if (password.length < 8) {
      setError(t('profile.passwordTooShort'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('profile.passwordsDoNotMatch'));
      return;
    }

    setPending(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Failed to reset password.');
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 3000);
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      title={success ? t('auth.passwordUpdatedTitle') : t('auth.setNewPasswordTitle')}
      subtitle={
        success
          ? t('auth.passwordUpdatedSubtitle')
          : t('auth.setNewPasswordSubtitle')
      }
      highlights={highlights}
      footer={
        <>
          {t('auth.rememberedPassword')}{' '}
          <Link href="/login" className="font-bold text-purple-600 hover:text-purple-700">
            {t('auth.backToSignIn')}
          </Link>
        </>
      }
    >
      {success ? (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 text-center py-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="text-[15px] font-bold text-slate-900">{t('auth.successTitle')}</p>
          <p className="mt-2 text-[13px] text-slate-500">
            {t('auth.successMessage')}
          </p>
          <Link
            href="/login"
            className="mt-6 flex min-h-12 w-full items-center justify-center rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 shadow-md shadow-purple-200"
          >
            {t('auth.signInNow')}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <AuthField label={t('auth.newPasswordLabel')} htmlFor="new-password" error={error ?? undefined}>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className={cn(authInputClass, error && authInputErrorClass, 'pr-10')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </AuthField>

          <AuthField label={t('auth.confirmNewPasswordLabel')} htmlFor="confirm-password">
            <input
              id="confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••••"
              className={cn(authInputClass, 'pr-10')}
            />
          </AuthField>

          <button
            type="submit"
            disabled={pending || !token}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70 shadow-md shadow-purple-200"
          >
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('auth.updatingPassword')}
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                {t('auth.resetPasswordButton')}
              </>
            )}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

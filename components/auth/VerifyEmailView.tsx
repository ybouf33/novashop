'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle, MailCheck, ShieldCheck } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

export function VerifyEmailView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setError('Invalid or missing verification token.');
      return;
    }

    async function verify() {
      try {
        const res = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();

        if (!res.ok) {
          setStatus('error');
          setError(data.error ?? 'Verification failed.');
        } else {
          setStatus('success');
          setTimeout(() => {
            router.push('/login');
          }, 4000);
        }
      } catch {
        setStatus('error');
        setError('An unexpected error occurred.');
      }
    }

    void verify();
  }, [token, router]);

  const highlights = [
    'Your account is now secure and ready to use.',
    'You can now sign in and place orders.',
    'Verified members get access to exclusive deals.',
    'Need help? Contact support at help@novashop.com',
  ];

  return (
    <AuthShell
      title={
        status === 'verifying'
          ? 'Verifying email...'
          : status === 'success'
            ? 'Email verified!'
            : 'Verification failed'
      }
      subtitle={
        status === 'verifying'
          ? 'Please wait while we confirm your email address.'
          : status === 'success'
            ? 'Your account has been activated. Redirecting you to sign in...'
            : 'We couldn\'t verify your email address.'
      }
      highlights={highlights}
      footer={
        <Link href="/login" className="font-bold text-purple-600 hover:text-purple-700">
          Back to sign in
        </Link>
      }
    >
      <div className="py-8 text-center">
        {status === 'verifying' && (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-purple-600" />
            <p className="text-[14px] font-medium text-slate-500">Checking your token...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-6 shadow-sm shadow-emerald-50">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="text-[15px] font-bold text-slate-900">Successfully verified!</p>
            <p className="mt-2 text-[13px] text-slate-500">
              Welcome to the VegasTech community. You can now access your profile and start shopping.
            </p>
            <Link
              href="/login"
              className="mt-8 flex min-h-12 w-full items-center justify-center rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-all hover:bg-purple-700 shadow-lg shadow-purple-100"
            >
              Sign in now
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-6 shadow-sm shadow-rose-50">
              <XCircle className="h-8 w-8" />
            </div>
            <p className="text-[15px] font-bold text-slate-900">Something went wrong</p>
            <p className="mt-2 text-[13px] text-slate-500 px-4">
              {error || 'The verification link is invalid or has already been used.'}
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <Link
                href="/login"
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 text-[13.5px] font-extrabold text-white transition-all hover:bg-slate-800"
              >
                Go to sign in
              </Link>
              <Link
                href="/help"
                className="text-[12px] font-bold text-slate-400 hover:text-purple-600 transition-colors"
              >
                Contact support if you're stuck
              </Link>
            </div>
          </div>
        )}
      </div>
    </AuthShell>
  );
}

'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function AdminSetupAccountView() {
  const at = useAdminTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [pending, setPending] = useState(true);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Invalid or missing invitation token.');
      setPending(false);
      return;
    }

    async function validateToken() {
      try {
        const res = await fetch(`/api/admin/users/invitation?token=${token}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'This invitation is no longer valid.');
        } else {
          setEmail(data.email);
          setRole(data.role);
        }
      } catch {
        setError('Could not reach the server.');
      } finally {
        setPending(false);
      }
    }

    void validateToken();
  }, [token]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !token) return;

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/users/invitation/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, name, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to set up account.');
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push('/admin');
        }, 2000);
      }
    } catch {
      setError('An unexpected error occurred.');
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'min-h-12 w-full rounded-xl border border-slate-200 bg-white ps-10 pe-4 text-[13.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-300 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-50';

  if (pending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-xl shadow-purple-200">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-900">
            {at("Set up your staff account")}</h1>
          <p className="mt-2 text-[14px] font-medium leading-relaxed text-slate-500">
            {success
              ? at("Your account has been created successfully.")
              : `Join VegasTech Admin as ${role || 'Staff'}.`}
          </p>
        </div>

        {success ? (
          <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <p className="mt-4 text-[15px] font-bold text-slate-900">{at("Ready to go!")}</p>
              <p className="mt-1 text-[13px] font-medium text-slate-500">
                {at("Redirecting you to the admin dashboard...")}</p>
              <Link
                href="/admin"
                className="mt-6 flex min-h-11 w-full items-center justify-center rounded-xl bg-purple-600 text-[13px] font-bold text-white transition-all hover:bg-purple-700 shadow-md"
              >
                {at("Go to Dashboard")}</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-100/50 p-4">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                {at("Invited email")}</p>
              <p className="mt-0.5 text-[14px] font-bold text-slate-700">{email}</p>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Full name")}</span>
              <span className="relative block">
                <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={at("e.g. Jane Doe")}
                  className={inputClass}
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Choose password")}</span>
              <span className="relative block">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={reveal ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={at("••••••••")}
                  className={cn(inputClass, 'pe-11')}
                />
                <button
                  type="button"
                  onClick={() => setReveal(!reveal)}
                  className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-700"
                >
                  {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Confirm password")}</span>
              <span className="relative block">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={reveal ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={at("••••••••")}
                  className={inputClass}
                />
              </span>
            </label>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-bold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70 shadow-lg shadow-purple-100"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {at("Creating account…")}</>
              ) : (
                'Create my account'
              )}
            </button>

            <p className="text-center text-[12px] font-medium text-slate-400">
              {at("By joining you agree to the staff code of conduct.")}</p>
          </form>
        )}
      </div>
    </div>
  );
}

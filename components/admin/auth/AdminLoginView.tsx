'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { cn } from '@/lib/utils';

const HIGHLIGHTS = [
  'Live revenue, orders and conversion KPIs',
  'Catalog, inventory and order management',
  'One-click Google, Meta and TikTok tag setup',
];

const inputClass =
  'min-h-12 w-full rounded-xl border border-slate-200 bg-white ps-10 pe-4 text-[13.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-300 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-50';

interface AdminLoginViewProps {
  /** Already validated by the route shell to be an in-app `/admin` path. */
  redirectTo: string;
}

export function AdminLoginView({ redirectTo }: AdminLoginViewProps) {
  const at = useAdminTranslation();
  const router = useRouter();
  const { signIn } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [remember, setRemember] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);
    const result = await signIn(email, password, remember);
    if (!result.ok) {
      setError(result.error ?? 'Could not sign you in.');
      setPending(false);
      return;
    }
    router.replace(redirectTo);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      {/* Brand panel — a compact header on phones so the form stays above the fold. */}
      <div className="relative overflow-hidden bg-slate-900 px-5 py-7 sm:px-8 lg:w-[44%] lg:px-12 lg:py-14">
        <div className="pointer-events-none absolute -end-16 -top-20 h-64 w-64 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -start-10 h-64 w-64 rounded-full bg-purple-500/15 blur-3xl" />

        <div className="relative flex h-full flex-col">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 text-sm font-black text-white">
              N
            </span>
            <span className="text-[15px] font-black tracking-tight text-white">{at("VegasTech")}</span>
            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-slate-300">
              {at("Admin")}</span>
          </Link>

          <div className="mt-8 lg:mt-auto">
            <h2 className="text-xl font-black leading-tight tracking-tight text-white sm:text-2xl lg:text-3xl">
              {at("Run the whole store from one place.")}</h2>
            <p className="mt-2 max-w-md text-[13px] font-medium leading-relaxed text-slate-400">
              {at("Orders, catalog, customers, content and every third-party tag — without leaving the panel.")}</p>

            <ul className="mt-6 hidden space-y-2.5 lg:block">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-purple-400" />
                  <span className="text-[13px] font-medium text-slate-300">{item}</span>
                </li>
              ))}
            </ul>
          </div>


        </div>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 sm:py-12">
        <div className="w-full max-w-sm">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {at("Back to storefront")}</Link>

          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-slate-900">
            {at("Sign in to admin")}</h1>
          <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-slate-400">
            {at("Staff accounts only. Shopper accounts use the")}{' '}
            <Link href="/login" className="font-bold text-purple-600 hover:text-purple-700">
              {at("customer sign-in")}</Link>
            .
          </p>



          <form onSubmit={submit} className="mt-5 space-y-3.5">
            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Work email")}</span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={at("you@novashop.com")}
                  className={inputClass}
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11.5px] font-black uppercase tracking-wider text-slate-500">
                {at("Password")}</span>
              <span className="relative block">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={reveal ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={at("••••••••")}
                  className={cn(inputClass, 'pe-11')}
                />
                <button
                  type="button"
                  onClick={() => setReveal((value) => !value)}
                  aria-label={reveal ? at("Hide password") : at("Show password")}
                  className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-700"
                >
                  {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>

            {error && (
              <p
                role="alert"
                className="animate-in fade-in rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-bold text-rose-700 duration-150"
              >
                {error}
              </p>
            )}

            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
              />
              <span className="text-[12.5px] font-bold text-slate-600">
                {at("Keep me signed in on this device")}</span>
            </label>

            <button
              type="submit"
              disabled={pending}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70"
            >
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {at("Signing in…")}</>
              ) : (
                'Sign in'
              )}
            </button>
          </form>


        </div>
      </div>
    </div>
  );
}

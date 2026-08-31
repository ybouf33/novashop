'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, MailCheck, Send } from 'lucide-react';
import {
  AuthField,
  AuthShell,
  authInputClass,
  authInputErrorClass,
} from '@/components/auth/AuthShell';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

export function ForgotPasswordView() {
  const t = useT();
  const { requestReset } = useCustomerAuth();

  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const highlights = [
    t('auth.forgotHighlight1'),
    t('auth.forgotHighlight2'),
    t('auth.forgotHighlight3'),
    t('auth.forgotHighlight4'),
  ];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);
    const result = await requestReset(email);
    setPending(false);

    if (!result.ok) {
      setError(result.error ?? 'Could not send the reset link.');
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell
      title={sent ? t('auth.checkInboxTitle') : t('auth.forgotPasswordTitle')}
      subtitle={
        sent
          ? t('auth.checkInboxSubtitle')
          : t('auth.forgotPasswordSubtitle')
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
      {sent ? (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-5 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <MailCheck className="h-5 w-5" />
            </span>
            <p className="mt-3.5 text-[14px] font-black tracking-tight text-slate-900">
              {t('auth.resetLinkSent')}
            </p>
            <p className="mt-1 text-[12.5px] font-medium leading-relaxed text-slate-500">
              {t('auth.resetInstructionsSent', { email: email.trim() })}
            </p>
          </div>

          <ul className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-4">
            <li className="text-[12px] font-medium leading-relaxed text-slate-500">
              {t('auth.spamHint')}
            </li>
          </ul>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => setSent(false)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-[13px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {t('auth.useDifferentEmail')}
            </button>
            <Link
              href="/help"
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-50 text-[13px] font-bold text-slate-600 transition-colors hover:bg-slate-100"
            >
              {t('auth.getHelp')}
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <AuthField label={t('auth.email')} htmlFor="reset-email" error={error ?? undefined}>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className={cn(authInputClass, error && authInputErrorClass)}
            />
          </AuthField>

          <button
            type="submit"
            disabled={pending}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70 shadow-md shadow-purple-200"
          >
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('auth.sendingLink')}
              </>
            ) : (
              <>
                <Send className="h-4 w-4 rtl:rotate-180" />
                {t('auth.sendResetLink')}
              </>
            )}
          </button>

          <p className="text-[11.5px] font-medium leading-relaxed text-slate-400">
            {t('auth.forgotSecurityNote')}
          </p>
        </form>
      )}
    </AuthShell>
  );
}

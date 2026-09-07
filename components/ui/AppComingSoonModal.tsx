'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, Smartphone, X, CheckCircle2, Bell, Send, Check } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

interface AppComingSoonModalProps {
  isOpen: boolean;
  onClose: () => void;
  platform?: 'ios' | 'android' | null;
}

export function AppComingSoonModal({
  isOpen,
  onClose,
  platform = null,
}: AppComingSoonModalProps) {
  const t = useT();
  const { settings } = useStoreSettings();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    // Simulate instant subscription
    await new Promise((resolve) => setTimeout(resolve, 400));
    setSubmitting(false);
    setSubscribed(true);

    addToast({
      type: 'success',
      title: t('appModal.badge'),
      subtitle: t('appModal.subscribed'),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-100 z-10 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 end-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Top Icon & Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white shadow-lg shadow-purple-500/25 mb-4">
            <Smartphone className="h-8 w-8 stroke-[2.2]" />
            <span className="absolute -top-1.5 -end-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-xs">
              <Sparkles className="h-3 w-3 fill-current" />
            </span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-purple-700 border border-purple-100">
            <Sparkles className="h-3 w-3" />
            {t('appModal.badge')}
          </span>

          <h3 className="mt-3 text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {t('appModal.title')}
          </h3>

          <p className="mt-2 text-xs sm:text-sm font-medium leading-relaxed text-slate-500 max-w-md">
            {t('appModal.subtitle')}
          </p>
        </div>

        {/* Platforms Status Pills */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* iOS Card */}
          <div
            className={cn(
              'flex items-center gap-3 p-3.5 rounded-2xl border transition-all',
              platform === 'ios'
                ? 'border-purple-600 bg-purple-50/40 ring-2 ring-purple-100'
                : 'border-slate-100 bg-slate-50/80'
            )}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black text-white">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.13c.64-.78 1.08-1.85.96-2.93-.93.04-2.07.62-2.74 1.4-.6.7-1.12 1.81-.98 2.87 1.05.08 2.12-.56 2.76-1.34z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-slate-900 truncate">App Store</p>
              <span className="text-[10px] font-bold text-purple-600 block">
                {t('appModal.inDevelopment')}
              </span>
            </div>
          </div>

          {/* Android Card */}
          <div
            className={cn(
              'flex items-center gap-3 p-3.5 rounded-2xl border transition-all',
              platform === 'android'
                ? 'border-purple-600 bg-purple-50/40 ring-2 ring-purple-100'
                : 'border-slate-100 bg-slate-50/80'
            )}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black text-white">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M3 20.5v-17c0-.55.33-1.03.84-1.24L14.25 12 3.84 21.74c-.51-.21-.84-.69-.84-1.24zm12.67-7.09L6.5 2.58l11.17 6.44c.48.28.83.74.83 1.28 0 .54-.35 1-.83 1.28l-2 1.15z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-slate-900 truncate">Google Play</p>
              <span className="text-[10px] font-bold text-purple-600 block">
                {t('appModal.inDevelopment')}
              </span>
            </div>
          </div>
        </div>

        {/* Email Notification Form */}
        <div className="mt-6 rounded-2xl bg-slate-50 p-4 border border-slate-100">
          {!subscribed ? (
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Bell className="h-3.5 w-3.5 text-purple-600" />
                <span>{t('appModal.notifyMe')}</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('appModal.emailPlaceholder')}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-100"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 active:scale-95 transition-all shadow-xs shrink-0"
                >
                  <Send className="h-3.5 w-3.5 rtl:rotate-180" />
                  <span>{t('home.newsletter.button')}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-2 py-1 text-center text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span>{t('appModal.subscribed')}</span>
            </div>
          )}
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
        >
          {t('appModal.gotIt')}
        </button>
      </div>
    </div>
  );
}

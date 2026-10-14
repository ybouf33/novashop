'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Camera, Check, ChevronDown, ChevronUp, Eye, EyeOff, Loader2, MapPin, Phone, Sparkles, UserPlus } from 'lucide-react';
import {
  AuthField,
  AuthShell,
  authInputClass,
  authInputErrorClass,
} from '@/components/auth/AuthShell';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useToast } from '@/context/ToastContext';
import { useT } from '@/context/LocaleContext';
import { AvatarPicker, AVATAR_PRESETS } from '@/components/account/AvatarPicker';
import { cn } from '@/lib/utils';
import { SocialAuthButtons } from './SocialAuthButtons';

export function RegisterView() {
  const router = useRouter();
  const { signUp } = useCustomerAuth();
  const { addToast } = useToast();
  const t = useT();

  const highlights = [
    t('auth.regHighlight1'),
    t('auth.regHighlight2'),
    t('auth.regHighlight3'),
    t('auth.regHighlight4'),
  ];

  const rules = [
    { label: t('auth.ruleLength'), test: (v: string) => v.length >= 8 },
    { label: t('auth.ruleNumber'), test: (v: string) => /\d/.test(v) },
    { label: t('auth.ruleLetter'), test: (v: string) => /[a-zA-Z]/.test(v) },
  ];

  const [verificationEmailSent, setVerificationEmailSent] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('');
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  // Delivery Address (Optional initially, creates default address)
  const [showAddress, setShowAddress] = useState(false);
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [deliveryCities, setDeliveryCities] = useState<{ id: string; name: string; postalCode?: string }[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/delivery/cities', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Cities unavailable');
      const data = await response.json(); setDeliveryCities(data.cities || []);
    }).catch(() => {}).finally(() => setCitiesLoading(false));
    return () => controller.abort();
  }, []);

  const [country, setCountry] = useState('Morocco');
  const [zip, setZip] = useState('');

  const [accepted, setAccepted] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);

  const strength = useMemo(() => rules.filter((rule) => rule.test(password)).length, [password]);

  const initials = useMemo(() => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'NS';
    return (parts[0][0] + (parts[1]?.[0] ?? parts[0][1] ?? '')).toUpperCase();
  }, [name]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    if (!name.trim()) {
      setError({ message: t('auth.tellUsName'), field: 'name' });
      return;
    }
    if (!phone.trim() || phone.trim().length < 5) {
      setError({ message: t('auth.phoneRequired'), field: 'phone' });
      return;
    }
    if (!accepted) {
      setError({ message: t('auth.acceptTerms') });
      return;
    }

    setPending(true);
    setError(null);

    const addressData = streetAddress.trim()
      ? {
          address: streetAddress.trim(),
          city: city.trim() || 'City',
          country: country.trim() || 'Morocco',
          zip: zip.trim(),
        }
      : undefined;

    const result = await signUp(name, email, password, phone, avatar, addressData);
    setPending(false);

    if (!result.ok) {
      setError({ message: result.error ?? t('auth.creatingAccount'), field: result.field });
      return;
    }

    if (result.needsVerification) {
        setVerificationEmailSent(result.verificationEmailSent !== false);
        setSent(true);
        return;
    }

    addToast({
      type: 'success',
      title: t('auth.accountCreated'),
      subtitle: t('auth.welcomeUser', { name: name.trim().split(' ')[0] }),
    });

    // Force a hard navigation to profile to ensure server components see the new session
    window.location.href = '/profile';
  };

  if (sent) {
    return (
      <AuthShell
        title={t(verificationEmailSent ? 'auth.checkInbox' : 'auth.accountPending')}
        subtitle={t(verificationEmailSent ? 'auth.verificationSent' : 'auth.verificationFailed')}
        highlights={highlights}
        footer={
          <>
            Already verified?{' '}
            <Link href="/login" className="font-bold text-purple-600 hover:text-purple-700">
              Sign in here
            </Link>
          </>
        }
      >
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-100">
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-4 text-[15px] font-black tracking-tight text-slate-900">
              {t(verificationEmailSent ? 'auth.verificationSent' : 'auth.verificationFailed')}
            </p>
            <p className="mt-2 text-[13px] font-medium leading-relaxed text-slate-500">
              <span className="font-bold text-slate-900">{email}</span><br />
              {t(verificationEmailSent ? 'auth.activateLink' : 'auth.retryVerification')}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <p className="text-[12px] font-medium text-slate-400 text-center">
              Didn't receive the email? Check your spam folder or try signing in to resend.
            </p>
            <Link
              href="/login"
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 text-[13.5px] font-extrabold text-white transition-all hover:bg-slate-800"
            >
              Go to sign in
            </Link>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      highlights={highlights}
      footer={
        <>
          {t('auth.alreadyHaveAccount')}{' '}
          <Link href="/login" className="font-bold text-purple-600 hover:text-purple-700">
            {t('auth.signIn')}
          </Link>
        </>
      }
    >
      <SocialAuthButtons />

      <form onSubmit={submit} className="space-y-4" noValidate>
        {/* Avatar Selector Banner */}
        <div className="flex items-center gap-3.5 bg-slate-50/80 p-3 rounded-2xl border border-slate-100/90">
          <div
            onClick={() => setAvatarPickerOpen(true)}
            className="relative w-13 h-13 rounded-2xl overflow-hidden cursor-pointer shrink-0 group ring-2 ring-purple-100 shadow-sm"
          >
            {avatar ? (
              <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-black text-base">
                {initials}
              </span>
            )}
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800">{t('auth.avatar')}</p>
            <button
              type="button"
              onClick={() => setAvatarPickerOpen(true)}
              className="text-[11px] font-bold text-purple-600 hover:underline mt-0.5"
            >
              {avatar ? t('auth.changeAvatar') : t('auth.chooseAvatar')}
            </button>
          </div>
        </div>

        <AuthField
          label={t('auth.name')}
          htmlFor="register-name"
          error={error?.field === 'name' ? error.message : undefined}
        >
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('auth.namePlaceholder')}
            className={cn(authInputClass, error?.field === 'name' && authInputErrorClass)}
          />
        </AuthField>

        <AuthField
          label={t('auth.email')}
          htmlFor="register-email"
          error={error?.field === 'email' ? error.message : undefined}
        >
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('auth.emailPlaceholder')}
            className={cn(authInputClass, error?.field === 'email' && authInputErrorClass)}
          />
        </AuthField>

        {/* Required Phone Number Field */}
        <AuthField
          label={`${t('auth.phoneNumber')} *`}
          htmlFor="register-phone"
          error={error?.field === 'phone' ? error.message : undefined}
        >
          <div className="relative">
            <input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('auth.phonePlaceholder')}
              className={cn(authInputClass, error?.field === 'phone' && authInputErrorClass)}
            />
            <Phone className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </AuthField>

        <AuthField
          label={t('auth.password')}
          htmlFor="register-password"
          error={error?.field === 'password' ? error.message : undefined}
        >
          <div className="relative">
            <input
              id="register-password"
              type={reveal ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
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

          {/* Strength meter only appears once typing starts — an empty red bar is just noise */}
          {password.length > 0 && (
            <div className="mt-2.5">
              <div className="flex gap-1.5">
                {rules.map((rule, index) => (
                  <span
                    key={rule.label}
                    className={cn(
                      'h-1 flex-1 rounded-full transition-colors',
                      index < strength
                        ? strength === 3
                          ? 'bg-emerald-500'
                          : 'bg-amber-400'
                        : 'bg-slate-100'
                    )}
                  />
                ))}
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {rules.map((rule) => {
                  const met = rule.test(password);
                  return (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-1 text-[11.5px] font-bold',
                        met ? 'text-emerald-600' : 'text-slate-400'
                      )}
                    >
                      <Check className={cn('h-3 w-3', met ? 'opacity-100' : 'opacity-30')} />
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </AuthField>

        {/* Optional Delivery Address Toggle */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowAddress(!showAddress)}
            className="flex items-center justify-between w-full p-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 text-xs font-bold text-slate-700 transition-colors border border-slate-100"
          >
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-purple-600" />
              {t('auth.deliveryAddress')}
            </span>
            {showAddress ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {showAddress && (
            <div className="mt-3 p-3.5 bg-slate-50/50 rounded-2xl border border-slate-100 space-y-3 animate-in fade-in duration-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('auth.streetAddress')}</label>
                <input
                  type="text"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder={t('auth.streetPlaceholder')}
                  className={authInputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('auth.city')}</label>
                  {deliveryCities.length ? <select aria-label={t('auth.city')} value={city} className={authInputClass} onChange={e => {
                    const selected = deliveryCities.find(item => item.name === e.target.value);
                    setCity(e.target.value); setZip(selected?.postalCode || '');
                  }}><option value="">{t('auth.cityPlaceholder')}</option>{deliveryCities.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}</select> : <input type="text" aria-label={t('auth.city')} value={city} disabled={citiesLoading} onChange={e => setCity(e.target.value)} placeholder={t('auth.cityPlaceholder')} className={authInputClass} />}
                  {!citiesLoading && !deliveryCities.length && <p className="mt-1 text-xs text-slate-500">{t('auth.cityManual')}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">{t('auth.postalCode')}</label>
                  <input
                    type="text"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    placeholder={t('auth.postalPlaceholder')}
                    className={authInputClass}
                  />
                  <p className="mt-1 text-xs text-slate-500">{t('auth.postalAuto')}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {error && !error.field && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-bold text-rose-700">
            {error.message}
          </p>
        )}

        <label className="flex items-start gap-2.5 text-[12.5px] font-medium leading-relaxed text-slate-500">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
          />
          <span>
            {t('auth.agreeTo', { terms: '__TERMS__', privacy: '__PRIVACY__' }).split(/(__TERMS__|__PRIVACY__)/).map((part, index) =>
              part === '__TERMS__' ? <Link key={index} href="/terms" className="font-bold text-purple-600">{t('auth.termsLink')}</Link> :
              part === '__PRIVACY__' ? <Link key={index} href="/privacy" className="font-bold text-purple-600">{t('auth.privacyLink')}</Link> : <React.Fragment key={index}>{part}</React.Fragment>
            )}
          </span>
        </label>

        <button
          type="submit"
          disabled={pending}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-purple-600 text-[13.5px] font-extrabold text-white transition-colors hover:bg-purple-700 disabled:opacity-70"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('auth.creatingAccount')}
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              {t('auth.signUp')}
            </>
          )}
        </button>
      </form>



      <AvatarPicker
        isOpen={avatarPickerOpen}
        onClose={() => setAvatarPickerOpen(false)}
        currentAvatar={avatar}
        initials={initials}
        onSelect={(newAvatar) => setAvatar(newAvatar)}
      />
    </AuthShell>
  );
}

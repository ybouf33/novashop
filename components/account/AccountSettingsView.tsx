'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AccountTabs } from '@/components/account/AccountTabs';
import { AvatarPicker } from '@/components/account/AvatarPicker';
import {
  Bell,
  Camera,
  Check,
  ChevronRight,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { CustomerView } from '@/lib/auth-guard';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useToast } from '@/context/ToastContext';
import { useT } from '@/context/LocaleContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Account settings for the signed-in shopper.
 */
export function AccountSettingsView({
  customer,
  orderCount,
  addressCount = 3,
}: {
  customer: CustomerView;
  orderCount: number;
  addressCount?: number;
}) {
  const router = useRouter();
  const { signOut, updateProfile } = useCustomerAuth();
  const { addToast } = useToast();
  const t = useT();

  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [avatar, setAvatar] = useState(customer.avatar || '');
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const isDirty =
    name.trim() !== customer.name ||
    phone.trim() !== (customer.phone || '') ||
    avatar !== (customer.avatar || '');

  const points = Math.round(customer.spent * 10);

  const handleSignOut = () => {
    setLeaving(true);
    signOut();
    router.push('/');
    router.refresh();
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    const result = await updateProfile({ name, phone, avatar });
    setSaving(false);

    if (result.ok) {
      setSaved(true);
      addToast({
        type: 'success',
        title: t('profile.profileUpdated'),
      });
      window.setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingPassword) return;

    if (newPassword !== confirmPassword) {
      setPasswordError(t('profile.passwordsDoNotMatch'));
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(t('profile.passwordTooShort'));
      return;
    }

    setChangingPassword(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.error || 'Failed to change password.');
      } else {
        setPasswordSuccess(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        addToast({
          type: 'success',
          title: t('profile.passwordUpdated'),
        });
        window.setTimeout(() => setPasswordSuccess(false), 5000);
      }
    } catch (err) {
      setPasswordError('An unexpected error occurred.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleAvatarSelect = async (newAvatar: string) => {
    setAvatar(newAvatar);
    await updateProfile({ avatar: newAvatar });
    addToast({
      type: 'success',
      title: t('profile.profileUpdated'),
    });
  };

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-5 sm:mb-8">
        <Link href="/" className="hover:text-purple-600 transition-colors">{t('nav.home')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{t('profile.title')}</span>
      </div>

      <AccountTabs />

      <div className="flex flex-col gap-6 sm:gap-8">

        {/* Profile Card */}
        <div className="bg-white p-6 sm:p-10 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-6 md:gap-8 relative overflow-hidden">
          <div className="absolute top-0 end-0 w-40 h-40 bg-purple-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

          {/* Avatar with change button */}
          <div className="relative shrink-0 group cursor-pointer" onClick={() => setAvatarPickerOpen(true)}>
            {avatar ? (
              <img
                src={avatar}
                alt={customer.name}
                className="h-24 w-24 sm:h-32 sm:w-32 rounded-[2rem] object-cover ring-4 ring-purple-100 shadow-xl"
              />
            ) : (
              <span className="flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center rounded-[2rem] bg-gradient-to-br from-purple-500 to-indigo-600 text-3xl sm:text-4xl font-black text-white ring-4 ring-purple-100 shadow-xl">
                {customer.initials}
              </span>
            )}
            <button
              type="button"
              className="absolute -bottom-2 -end-2 w-9 h-9 rounded-full bg-purple-600 text-white flex items-center justify-center border-2 border-white shadow-md group-hover:scale-110 transition-transform"
              title={t('auth.changeAvatar')}
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-w-0 text-center md:text-start space-y-2">
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight truncate">
                {name || customer.name}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-100 mx-auto md:mx-0">
                <ShieldCheck className="w-3 h-3" />
                {t('profile.signedIn')}
              </span>
            </div>
            <p className="text-[13px] sm:text-sm text-slate-400 font-medium capitalize">
              {t('profile.tierMember', { tier: customer.tier, date: formatDate(customer.joinedAt) })}
            </p>
            <div className="flex items-center justify-center md:justify-start gap-6 pt-2">
              <Stat label={t('profile.orders')} value={String(orderCount)} />
              <span className="w-px h-8 bg-slate-100" />
              <Stat label={t('profile.spent')} value={formatCurrency(customer.spent)} />
              <span className="w-px h-8 bg-slate-100" />
              <Stat label={t('profile.points')} value={points > 999 ? `${(points / 1000).toFixed(1)}k` : String(points)} />
            </div>
          </div>

          <Link
            href="/profile/orders"
            className="hidden lg:flex items-center gap-2 px-6 py-2.5 bg-slate-50 text-slate-900 rounded-2xl font-bold text-xs hover:bg-slate-100 transition-all border border-slate-100 shrink-0"
          >
            {t('profile.viewOrders')}
            <ChevronRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>

        {/* Form Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">

          {/* Basic Info */}
          <form
            onSubmit={handleUpdate}
            className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6"
          >
            <div className="flex items-center justify-between border-b border-slate-50 pb-4">
              <h2 className="text-lg font-bold text-slate-900">{t('profile.personalDetails')}</h2>
              {isDirty && (
                <span className="text-[11px] font-bold text-purple-600 animate-pulse">
                  ● Unsaved changes
                </span>
              )}
            </div>

            <div className="space-y-4">
              <Field label={t('profile.fullName')} icon={User}>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClass}
                  autoComplete="name"
                />
              </Field>

              <Field label={t('profile.emailAddress')} icon={Mail}>
                <input
                  type="email"
                  value={customer.email}
                  className={`${inputClass} text-slate-500`}
                  readOnly
                />
              </Field>

              <Field label={t('profile.phoneNumber')} icon={Phone}>
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder={t('profile.phoneHint')}
                  className={inputClass}
                  autoComplete="tel"
                />
              </Field>
            </div>

            {saved && (
              <p className="animate-in fade-in flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-[12px] font-bold text-emerald-700 duration-150">
                <Check className="h-4 w-4 shrink-0" />
                {t('profile.profileUpdated')}
              </p>
            )}

            {/* Prominent Save Button */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={saving || !isDirty}
                className={cn(
                  'flex-1 py-3.5 px-5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]',
                  isDirty
                    ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-md shadow-purple-200 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                )}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('profile.saving')}
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {t('profile.saveChanges')}
                  </>
                )}
              </button>

              {isDirty && (
                <button
                  type="button"
                  onClick={() => {
                    setName(customer.name);
                    setPhone(customer.phone);
                    setAvatar(customer.avatar || '');
                  }}
                  className="py-3.5 px-4 rounded-2xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  {t('profile.cancel')}
                </button>
              )}
            </div>
          </form>

          {/* Other Settings */}
          <div className="space-y-6 sm:space-y-8">
            {/* Security / Change Password */}
            <form
              onSubmit={handleChangePassword}
              className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6"
            >
              <h2 className="text-lg font-bold text-slate-900 border-b border-slate-50 pb-4">
                {t('profile.security')}
              </h2>
              <div className="space-y-4">
                <Field label={t('profile.currentPassword')} icon={ShieldCheck}>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={inputClass}
                    autoComplete="current-password"
                  />
                </Field>
                <Field label={t('profile.newPassword')} icon={ShieldCheck}>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClass}
                    autoComplete="new-password"
                  />
                </Field>
                <Field label={t('profile.confirmNewPassword')} icon={ShieldCheck}>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={inputClass}
                    autoComplete="new-password"
                  />
                </Field>
              </div>

              {passwordError && (
                <p className="text-xs font-bold text-rose-600 px-1 animate-in fade-in slide-in-from-top-1">
                  {passwordError}
                </p>
              )}
              {passwordSuccess && (
                <p className="text-xs font-bold text-emerald-600 px-1 flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1">
                  <Check className="w-3.5 h-3.5" />
                  {t('profile.passwordUpdated')}
                </p>
              )}

              <button
                type="submit"
                disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
                className={cn(
                  'w-full py-3.5 px-5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]',
                  currentPassword && newPassword && confirmPassword
                    ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-md shadow-slate-200 cursor-pointer'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                )}
              >
                {changingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t('profile.saving')}
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    {t('profile.updatePassword')}
                  </>
                )}
              </button>
            </form>

            <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
              <h2 className="text-lg font-bold text-slate-900 border-b border-slate-50 pb-4">
                {t('profile.preferences')}
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-1">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500 shrink-0">
                      <Bell className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{t('profile.notifications')}</p>
                      <p className="text-[11px] text-slate-400 font-medium">{t('profile.notificationsDesc')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifications}
                    aria-label={t('profile.notifications')}
                    onClick={() => setNotifications((on) => !on)}
                    className={`relative h-6 w-12 shrink-0 rounded-full transition-colors ${
                      notifications ? 'bg-purple-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
                        notifications ? 'end-1' : 'start-1'
                      }`}
                    />
                  </button>
                </div>

                {addressCount > 0 && (
                  <Link
                    href="/profile/addresses"
                    className="flex items-center justify-between p-1 group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 shrink-0">
                        <MapPin className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">{t('nav.addresses')}</p>
                        <p className="text-[11px] text-slate-400 font-medium">
                          {addressCount} locations saved
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-slate-900 transition-colors rtl:rotate-180" />
                  </Link>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={leaving}
              className="w-full bg-slate-900 text-white py-4 rounded-[2rem] font-bold text-sm flex items-center justify-center gap-3 hover:bg-rose-600 transition-all shadow-xl shadow-slate-100 active:scale-[0.98] disabled:opacity-70 group"
            >
              {leaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4 group-hover:-translate-x-1 transition-transform rtl:rotate-180" />
              )}
              {leaving ? t('auth.signingOut') : t('profile.signOutAccount')}
            </button>
          </div>

        </div>

      </div>

      <AvatarPicker
        isOpen={avatarPickerOpen}
        onClose={() => setAvatarPickerOpen(false)}
        currentAvatar={avatar}
        initials={customer.initials}
        onSelect={handleAvatarSelect}
      />
    </div>
  );
}

const inputClass =
  'w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 pe-12 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600/10 focus:bg-white transition-all';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center md:text-start">
      <p className="text-lg font-black text-slate-900">{value}</p>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{label}</p>
    </div>
  );
}

function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ms-1">
        {label}
      </span>
      <span className="relative block">
        {children}
        <Icon className="absolute end-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
      </span>
    </label>
  );
}

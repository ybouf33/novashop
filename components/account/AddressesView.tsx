'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { MapPin, Home, Briefcase, Plus, Trash2, Check, Loader2, Info } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useLocale, useT } from '@/context/LocaleContext';
import { SearchableCountrySelect } from '@/components/ui/SearchableCountrySelect';
import { SearchableCitySelect } from '@/components/ui/SearchableCitySelect';
import { cn } from '@/lib/utils';
import type { DbAddress } from '@/lib/db/queries';

const TYPE_ICON = { home: Home, work: Briefcase, other: MapPin } as const;

export function AddressesView() {
  const { addToast } = useToast();
  const { locale } = useLocale();
  const t = useT();

  const [addresses, setAddresses] = useState<DbAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/addresses');
      const data = await res.json();
      if (data.addresses) setAddresses(data.addresses);
    } catch (err) {
      console.error('Failed to load addresses:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const [newAddress, setNewAddress] = useState<Partial<DbAddress>>({
    label: '',
    type: 'home',
    recipient: '',
    phone: '',
    address: '',
    city: '',
    country: 'Morocco',
    zip: '',
    isDefault: false,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAddress),
      });
      if (res.ok) {
        setShowAdd(false);
        setNewAddress({
          label: '',
          type: 'home',
          recipient: '',
          phone: '',
          address: '',
          city: '',
          country: 'Morocco',
          zip: '',
          isDefault: false,
        });
        await load();
        addToast({ type: 'success', title: t('addresses.successAdd') });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (address: DbAddress) => {
    if (!confirm(t('addresses.confirmDelete'))) return;
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: address.id }),
      });
      if (res.ok) {
        await load();
        addToast({ type: 'success', title: t('addresses.successRemove') });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSetDefault = async (address: DbAddress) => {
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set-default', id: address.id }),
      });
      if (res.ok) {
        await load();
        addToast({ type: 'success', title: t('addresses.successDefault') });
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <SidebarPageLayout
      title={t('addresses.title')}
      subtitle={t('addresses.subtitle')}
      actions={
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-2xl bg-purple-600 px-5 py-2.5 text-[13px] font-extrabold text-white shadow-md shadow-purple-200 transition-all hover:bg-purple-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>{t('addresses.addNew')}</span>
        </button>
      }
    >
      {/* Modal Add Address */}
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-black text-slate-900">{t('addresses.addNew')}</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder={t('addresses.label')}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-purple-600"
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                />
                <select
                  className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:border-purple-600"
                  value={newAddress.type}
                  onChange={(e) => setNewAddress({ ...newAddress, type: e.target.value as any })}
                >
                  <option value="home">{t('addresses.typeHome')}</option>
                  <option value="work">{t('addresses.typeWork')}</option>
                  <option value="other">{t('addresses.typeOther')}</option>
                </select>
              </div>

              <input
                required
                placeholder={t('addresses.recipient')}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-purple-600"
                value={newAddress.recipient}
                onChange={(e) => setNewAddress({ ...newAddress, recipient: e.target.value })}
              />

              <input
                required
                type="tel"
                placeholder={t('addresses.phone')}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-purple-600"
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
              />

              <input
                required
                placeholder={t('addresses.address')}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-purple-600"
                value={newAddress.address}
                onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SearchableCountrySelect
                  value={newAddress.country || ''}
                  onChange={(val) => setNewAddress({ ...newAddress, country: val, city: '' })}
                  locale={locale}
                  placeholder={t('addresses.country')}
                  required
                />

                <SearchableCitySelect
                  country={newAddress.country}
                  value={newAddress.city || ''}
                  onChange={(city) => setNewAddress({ ...newAddress, city })}
                  placeholder={t('addresses.city')}
                  required
                />
              </div>

              <input
                required
                placeholder={t('addresses.zip')}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-purple-600"
                value={newAddress.zip}
                onChange={(e) => setNewAddress({ ...newAddress, zip: e.target.value })}
              />

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={newAddress.isDefault}
                  onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                  className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="isDefault" className="text-xs font-bold text-slate-700 cursor-pointer">
                  {t('addresses.setAsDefault')}
                </label>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-xs text-slate-700 transition-colors"
                >
                  {t('addresses.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {t('addresses.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Addresses Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {addresses.map((address) => {
          const Icon = TYPE_ICON[address.type] || MapPin;
          const isDefault = address.isDefault;

          return (
            <div
              key={address.id}
              className={cn(
                'rounded-[2rem] border bg-white p-6 shadow-xs transition-all',
                isDefault
                  ? 'border-purple-200 ring-1 ring-purple-100'
                  : 'border-slate-100 hover:border-slate-200 hover:shadow-md'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                      isDefault ? 'bg-purple-50 text-purple-600' : 'bg-slate-50 text-slate-400'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[15px] font-black text-slate-900">{address.label}</h3>
                      {isDefault && (
                        <span className="rounded-full bg-purple-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                          {t('addresses.defaultBadge')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-400">{address.recipient}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleRemove(address)}
                    className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500"
                    aria-label={`Remove ${address.label}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-0.5 text-[13px] font-medium leading-relaxed text-slate-500">
                <p>{address.address}</p>
                <p>{address.city}, {address.zip}</p>
                <p>{address.country}</p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-[11px] font-bold text-slate-400">{address.phone}</span>
                {isDefault ? (
                  <span className="flex items-center gap-1.5 text-[11px] font-black text-purple-600">
                    <Check className="h-3.5 w-3.5" />
                    {t('addresses.defaultLabel')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(address)}
                    className="rounded-full bg-slate-50 px-4 py-1.5 text-[11px] font-black text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    {t('addresses.setDefault')}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Address Card */}
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="group flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[2rem] border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center transition-all hover:border-purple-300 hover:bg-purple-50/40"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-xs transition-colors group-hover:bg-purple-600">
            <Plus className="h-5 w-5 text-slate-400 transition-colors group-hover:text-white" />
          </div>
          <div>
            <p className="text-[13px] font-black text-slate-900">{t('addresses.addNewCard')}</p>
            <p className="mt-1 text-[11px] font-medium text-slate-400">
              {t('addresses.addNewCardSub')}
            </p>
          </div>
        </button>
      </section>

      {/* Delivery note */}
      <section className="my-14 rounded-[2rem] border border-slate-100 bg-slate-50/70 p-6 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-[13px] font-black text-slate-900">{t('addresses.deliveryNote')}</h3>
          <p className="max-w-2xl text-[13px] font-medium leading-relaxed text-slate-500">
            {t('addresses.deliveryNoteBody')}
          </p>
        </div>
      </section>
    </SidebarPageLayout>
  );
}

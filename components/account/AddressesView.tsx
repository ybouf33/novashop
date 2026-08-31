'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { MapPin, Home, Briefcase, Plus, Pencil, Trash2, Check, Loader2 } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';
import type { DbAddress } from '@/lib/db/queries';

const TYPE_ICON = { home: Home, work: Briefcase, other: MapPin } as const;

export function AddressesView() {
  const { addToast } = useToast();
  const [addresses, setAddresses] = useState<DbAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [countries, setCountries] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/addresses');
      const data = await res.json();
      if (data.addresses) setAddresses(data.addresses);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Load countries
    fetch('https://countriesnow.space/api/v0.1/countries/iso')
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setCountries(data.data.map((c: any) => c.name).sort());
        }
      })
      .catch(err => console.error('Failed to fetch countries:', err));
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
    isDefault: false
  });

  // Load cities when country changes
  useEffect(() => {
    if (!newAddress.country) {
      setCities([]);
      return;
    }
    setLoadingCities(true);
    fetch('https://countriesnow.space/api/v0.1/countries/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: newAddress.country })
    })
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setCities(data.data.sort());
        } else {
          setCities([]);
        }
      })
      .catch(() => setCities([]))
      .finally(() => setLoadingCities(false));
  }, [newAddress.country]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAddress),
      });
      if (res.ok) {
        setShowAdd(false);
        setNewAddress({ label: '', type: 'home', recipient: '', phone: '', address: '', city: '', country: '', zip: '', isDefault: false });
        await load();
        addToast({ type: 'success', title: 'Address added successfully' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemove = async (address: DbAddress) => {
    if (!confirm('Are you sure you want to remove this address?')) return;
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: address.id }),
      });
      if (res.ok) {
        await load();
        addToast({ type: 'success', title: 'Address removed' });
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
        addToast({ type: 'success', title: 'Default address updated' });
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
      title="Addresses"
      subtitle="Manage the delivery addresses saved to your account"
      actions={
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 rounded-2xl bg-purple-600 px-5 py-2.5 text-[13px] font-extrabold text-white shadow-md shadow-purple-200 transition-all hover:bg-purple-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Address</span>
        </button>
      }
    >
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl space-y-6">
            <h2 className="text-xl font-bold">Add New Address</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Label (e.g. Home)" className="px-4 py-2 border rounded-xl" value={newAddress.label} onChange={e => setNewAddress({...newAddress, label: e.target.value})} />
                <select className="px-4 py-2 border rounded-xl" value={newAddress.type} onChange={e => setNewAddress({...newAddress, type: e.target.value as any})}>
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <input required placeholder="Recipient Name" className="w-full px-4 py-2 border rounded-xl" value={newAddress.recipient} onChange={e => setNewAddress({...newAddress, recipient: e.target.value})} />
              <input required placeholder="Phone Number" className="w-full px-4 py-2 border rounded-xl" value={newAddress.phone} onChange={e => setNewAddress({...newAddress, phone: e.target.value})} />
              <input required placeholder="Street Address" className="w-full px-4 py-2 border rounded-xl" value={newAddress.address} onChange={e => setNewAddress({...newAddress, address: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <select
                  required
                  className="px-4 py-2 border rounded-xl"
                  value={newAddress.country}
                  onChange={e => setNewAddress({...newAddress, country: e.target.value, city: ''})}
                >
                  <option value="">Select Country</option>
                  {countries.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <div className="relative">
                  <select
                    required
                    className={cn("w-full px-4 py-2 border rounded-xl appearance-none", loadingCities && "opacity-50")}
                    value={newAddress.city}
                    onChange={e => setNewAddress({...newAddress, city: e.target.value})}
                    disabled={!newAddress.country || loadingCities}
                  >
                    <option value="">{loadingCities ? 'Loading cities...' : 'Select City'}</option>
                    {cities.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {loadingCities && <Loader2 className="absolute right-2 top-2.5 w-4 h-4 animate-spin text-purple-600" />}
                </div>
              </div>
              <input required placeholder="ZIP Code" className="w-full px-4 py-2 border rounded-xl" value={newAddress.zip} onChange={e => setNewAddress({...newAddress, zip: e.target.value})} />

              <div className="flex items-center gap-2">
                <input type="checkbox" id="isDefault" checked={newAddress.isDefault} onChange={e => setNewAddress({...newAddress, isDefault: e.target.checked})} />
                <label htmlFor="isDefault" className="text-sm font-bold text-slate-600">Set as default</label>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-3 bg-slate-100 rounded-xl font-bold">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-purple-600 text-white rounded-xl font-bold">Save Address</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {addresses.map((address) => {
          const Icon = TYPE_ICON[address.type] || MapPin;
          const isDefault = address.isDefault;

          return (
            <div
              key={address.id}
              className={cn(
                'rounded-[2rem] border bg-white p-6 shadow-sm transition-all',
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
                        <span className="rounded-full bg-purple-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Default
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
                    Default delivery address
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(address)}
                    className="rounded-full bg-slate-50 px-4 py-1.5 text-[11px] font-black text-slate-700 transition-colors hover:bg-slate-100"
                  >
                    Set as default
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Add card */}
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="group flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[2rem] border-2 border-dashed border-slate-200 bg-slate-50/50 p-6 text-center transition-all hover:border-purple-300 hover:bg-purple-50/40"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm transition-colors group-hover:bg-purple-600">
            <Plus className="h-5 w-5 text-slate-400 transition-colors group-hover:text-white" />
          </div>
          <div>
            <p className="text-[13px] font-black text-slate-900">Add a new address</p>
            <p className="mt-1 text-[11px] font-medium text-slate-400">
              Save home, office or a gift address for faster checkout
            </p>
          </div>
        </button>
      </section>

      <section className="my-14 rounded-[2rem] border border-slate-100 bg-slate-50/70 p-6">
        <h3 className="text-[13px] font-black text-slate-900">Delivery note</h3>
        <p className="mt-1.5 max-w-2xl text-[13px] font-medium leading-relaxed text-slate-400">
          Orders ship to your default address unless you pick another one at checkout.
          Same-day delivery is available for Jakarta addresses on orders placed before 2 PM.
        </p>
      </section>
    </SidebarPageLayout>
  );
}

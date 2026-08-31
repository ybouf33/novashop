'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ChevronRight,
  ArrowLeft,
  Truck,
  MapPin,
  Plus,
  CreditCard as PaymentIcon,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useShop } from '@/context/ShopContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';
import type { DbAddress } from '@/lib/db/queries';

export default function CheckoutPage() {
  const { cartLines: items, cartCount, clearCart } = useShop();
  const { user } = useCustomerAuth();
  const { settings, loading, formatCurrency } = useStoreSettings();
  const t = useT();

  const [activeStep, setActiveStep] = useState<'shipping' | 'payment' | 'review'>('shipping');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'wallet' | 'bank' | 'cod' | 'paypal'>('card');

  // Address selection for logged-in users
  const [addresses, setAddresses] = useState<DbAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | 'new' | null>(null);
  const [addressesLoading, setAddressesLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: user?.email || '',
    firstName: user?.name.split(' ')[0] || '',
    lastName: user?.name.split(' ').slice(1).join(' ') || '',
    address: '',
    city: '',
    country: 'Morocco',
    zip: '',
    phone: user?.phone || '',
  });

  // Pre-fill user data when it becomes available
  React.useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        email: prev.email || user.email,
        firstName: prev.firstName || user.name.split(' ')[0] || '',
        lastName: prev.lastName || user.name.split(' ').slice(1).join(' ') || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  const [countries, setCountries] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const router = useRouter();

  // Load countries
  React.useEffect(() => {
    fetch('https://countriesnow.space/api/v0.1/countries/iso')
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setCountries(data.data.map((c: any) => c.name).sort());
        }
      })
      .catch(err => console.error('Failed to fetch countries:', err));
  }, []);

  // Load cities when country changes
  React.useEffect(() => {
    if (!formData.country) {
      setCities([]);
      return;
    }
    setLoadingLocations(true);
    fetch('https://countriesnow.space/api/v0.1/countries/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: formData.country })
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
      .finally(() => setLoadingLocations(false));
  }, [formData.country]);

  // Handle guest checkout restriction
  React.useEffect(() => {
    if (!loading && !user && !settings.guestCheckout) {
      router.push(`/login?returnTo=${encodeURIComponent('/checkout')}`);
    }
  }, [user, settings.guestCheckout, loading, router]);

  // Load addresses if logged in
  React.useEffect(() => {
    if (user) {
      setAddressesLoading(true);
      fetch('/api/addresses')
        .then(res => res.json())
        .then(data => {
          if (data.addresses) {
            setAddresses(data.addresses);
            const def = data.addresses.find((a: DbAddress) => a.isDefault) || data.addresses[0];
            if (def) {
              setSelectedAddressId(def.id);
              applyAddress(def);
            } else {
              setSelectedAddressId('new');
            }
          }
        })
        .finally(() => setAddressesLoading(false));
    }
  }, [user]);

  const applyAddress = (addr: DbAddress) => {
    setFormData(prev => ({
      ...prev,
      firstName: addr.recipient.split(' ')[0] || '',
      lastName: addr.recipient.split(' ').slice(1).join(' ') || '',
      address: addr.address,
      city: addr.city,
      country: addr.country,
      zip: addr.zip,
      phone: addr.phone || prev.phone,
    }));
  };

  const handleAddressChange = (id: number | 'new') => {
    setSelectedAddressId(id);
    if (id === 'new') {
      setFormData(prev => ({
        ...prev,
        address: '',
        city: '',
        country: '',
        zip: '',
      }));
    } else {
      const addr = addresses.find(a => a.id === id);
      if (addr) applyAddress(addr);
    }
  };

  const validateShipping = () => {
    const required = ['firstName', 'lastName', 'address', 'city', 'country', 'zip', 'phone'];
    if (!user) required.push('email');

    const fieldLabels: Record<string, string> = {
      firstName: t('checkout.firstName'),
      lastName: t('checkout.lastName'),
      address: t('checkout.shippingAddress'),
      city: t('checkout.city'),
      country: t('checkout.country'),
      zip: t('checkout.zipCode'),
      phone: t('checkout.phone'),
      email: t('checkout.emailAddress'),
    };

    for (const field of required) {
      if (!formData[field as keyof typeof formData]) {
        const label = fieldLabels[field] || field;
        setError(t('checkout.errorFill', { field: label }));
        return false;
      }
    }
    setError(null);
    return true;
  };

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const isFreeShipping = settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold;
  const shipping = isFreeShipping ? 0 : settings.standardRate;
  const tax = subtotal * (settings.taxRate / 100);
  const total = subtotal + shipping + tax;

  const handlePlaceOrder = async () => {
    setPlacing(true);
    setError(null);

    const payload = {
      items: items.map(item => ({
        productId: item.id,
        variant: item.submeta || '',
        qty: item.quantity
      })),
      customer: {
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone
      },
      shippingAddress: [
        `${formData.firstName} ${formData.lastName}`,
        formData.address,
        `${formData.city}, ${formData.zip}`,
        formData.country
      ],
      shipping,
      paymentMethod: paymentMethod === 'card' ? 'Credit Card' :
                     paymentMethod === 'paypal' ? 'PayPal' :
                     paymentMethod === 'bank' ? 'Bank Transfer' : 'Cash on Delivery',
      customerId: user?.id
    };

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to place order.');
      }

      // Success
      clearCart();
      router.push(`/order-confirmation?ref=${data.order.id}`);
    } catch (err: any) {
      setError(err.message);
      setPlacing(false);
    }
  };

  const steps = [
    { id: 'shipping', label: t('checkout.stepShipping'), icon: MapPin },
    { id: 'payment', label: t('checkout.stepPayment'), icon: PaymentIcon },
    { id: 'review', label: t('checkout.stepReview'), icon: CheckCircle2 },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-8 pt-4">
        <Link href="/" className="hover:text-purple-600 transition-colors">{t('nav.home')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <Link href="/bag" className="hover:text-purple-600 transition-colors">{t('nav.bag')}</Link>
        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
        <span className="text-slate-900 font-semibold">{t('checkout.title')}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Left Side: Forms */}
        <div className="flex-1 space-y-8">

          {/* Progress Indicator */}
          <div className="flex items-center justify-between bg-white p-6 rounded-3xl border border-slate-100 shadow-sm overflow-x-auto">
            {steps.map((step, idx) => {
              const isActive = step.id === activeStep;
              const isPast = steps.findIndex(s => s.id === activeStep) > idx;
              return (
                <React.Fragment key={step.id}>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
                      isActive ? 'bg-purple-600 text-white shadow-lg' :
                      isPast ? 'bg-emerald-50 text-emerald-500' : 'bg-slate-50 text-slate-400'
                    }`}>
                      {isPast ? <CheckCircle2 className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}
                    </div>
                    <div className="hidden sm:block">
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${isActive ? 'text-purple-600' : 'text-slate-400'}`}>
                        {t('checkout.step', { step: idx + 1 })}
                      </p>
                      <p className={`text-sm font-bold ${isActive ? 'text-slate-900' : 'text-slate-500'}`}>
                        {step.label}
                      </p>
                    </div>
                  </div>
                  {idx < steps.length - 1 && <div className="w-8 h-px bg-slate-100 mx-2" />}
                </React.Fragment>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {activeStep === 'shipping' && (
              <motion.div key="shipping" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-8">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">{t('checkout.shippingDetails')}</h2>
                    {!user && (
                      <Link href={`/login?returnTo=${encodeURIComponent('/checkout')}`} className="text-xs font-bold text-purple-600 hover:text-purple-700">
                        {t('checkout.signInFaster')}
                      </Link>
                    )}
                  </div>

                  {user && addresses.length > 0 && (
                    <div className="space-y-4">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.savedAddresses')}</label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {addresses.map((addr) => (
                          <button
                            key={addr.id}
                            onClick={() => handleAddressChange(addr.id)}
                            className={cn(
                              "text-left rtl:text-right p-4 rounded-2xl border-2 transition-all",
                              selectedAddressId === addr.id ? "border-purple-600 bg-purple-50/30" : "border-slate-50 hover:border-slate-100"
                            )}
                          >
                            <p className="font-black text-slate-900 text-[13px]">{addr.label}</p>
                            <p className="text-[11px] font-medium text-slate-500 mt-1">{addr.address}</p>
                            <p className="text-[11px] font-medium text-slate-500">{addr.city}, {addr.zip}</p>
                          </button>
                        ))}
                        <button
                          onClick={() => handleAddressChange('new')}
                          className={cn(
                            "text-left rtl:text-right p-4 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-1",
                            selectedAddressId === 'new' ? "border-purple-600 bg-purple-50/30" : "border-slate-200 hover:border-purple-200"
                          )}
                        >
                          <Plus className="w-4 h-4 text-slate-400" />
                          <span className="font-bold text-slate-600 text-xs">{t('checkout.newAddress')}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {!user && (
                      <div className="sm:col-span-2 space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.emailAddress')} <span className="text-rose-500">*</span></label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder={t('checkout.emailPlaceholder')}
                          className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-600/20"
                          required
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.firstName')}</label>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        placeholder={t('checkout.firstNamePlaceholder')}
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.lastName')}</label>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        placeholder={t('checkout.lastNamePlaceholder')}
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.phone')} <span className="text-rose-500">*</span></label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder={t('checkout.phonePlaceholder')}
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.country')} <span className="text-rose-500">*</span></label>
                      <select
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value, city: '' })}
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-600/20"
                        required
                      >
                        <option value="">{t('checkout.selectCountry')}</option>
                        {countries.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2 space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.shippingAddress')} <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder={t('checkout.addressPlaceholder')}
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.city')} <span className="text-rose-500">*</span></label>
                      <div className="relative">
                        <select
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className={cn(
                            "w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-600/20 appearance-none",
                            loadingLocations && "opacity-50 pointer-events-none"
                          )}
                          required
                          disabled={!formData.country || loadingLocations}
                        >
                          <option value="">{loadingLocations ? t('checkout.loadingCities') : t('checkout.selectCity')}</option>
                          {cities.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        {loadingLocations && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2">
                            <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.zipCode')} <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        value={formData.zip}
                        onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
                        placeholder={t('checkout.zipPlaceholder')}
                        className="w-full px-5 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none"
                        required
                      />
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-4">
                  {error && activeStep === 'shipping' && (
                    <p className="p-3 bg-rose-50 text-rose-600 text-[13px] font-bold rounded-xl border border-rose-100">
                      {error}
                    </p>
                  )}
                  <div className="flex justify-between items-center">
                    <Link href="/bag" className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-slate-900">
                      <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {t('checkout.backToBag')}
                    </Link>
                    <button onClick={() => validateShipping() && setActiveStep('payment')} className="px-8 py-3.5 bg-purple-600 text-white rounded-2xl font-bold text-sm shadow-lg hover:bg-purple-700 flex items-center gap-2">
                      {t('checkout.nextPayment')} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeStep === 'payment' && (
              <motion.div key="payment" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-8">
                  <h2 className="text-xl font-bold text-slate-900">{t('checkout.paymentInfo')}</h2>

                  <div className="grid gap-4">
                    {settings.cards && (
                      <label className={cn(
                        "flex items-center gap-4 p-5 border-2 rounded-3xl cursor-pointer transition-all",
                        paymentMethod === 'card' ? "border-purple-600 bg-purple-50/30" : "border-slate-100 hover:border-slate-200"
                      )}>
                        <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} />
                        <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", paymentMethod === 'card' ? "border-purple-600" : "border-slate-300")}>
                          {paymentMethod === 'card' && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 text-sm">{t('checkout.cardPayment')}</p>
                          <p className="text-xs text-slate-500 font-medium">{t('checkout.cardPaymentSubtitle')}</p>
                        </div>
                        <PaymentIcon className="w-5 h-5 text-slate-400" />
                      </label>
                    )}

                    {settings.paypal && (
                      <label className={cn(
                        "flex items-center gap-4 p-5 border-2 rounded-3xl cursor-pointer transition-all",
                        paymentMethod === 'paypal' ? "border-[#0070ba] bg-blue-50/30" : "border-slate-100 hover:border-slate-200"
                      )}>
                        <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'paypal'} onChange={() => setPaymentMethod('paypal')} />
                        <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", paymentMethod === 'paypal' ? "border-[#0070ba]" : "border-slate-300")}>
                          {paymentMethod === 'paypal' && <div className="w-2.5 h-2.5 rounded-full bg-[#0070ba]" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 text-sm">{t('checkout.paypal')}</p>
                          <p className="text-xs text-slate-500 font-medium">{t('checkout.paypalSubtitle')}</p>
                        </div>
                        <div className="text-[#0070ba] font-black italic text-lg">PayPal</div>
                      </label>
                    )}

                    {settings.bankTransfer && (
                      <label className={cn(
                        "flex items-center gap-4 p-5 border-2 rounded-3xl cursor-pointer transition-all",
                        paymentMethod === 'bank' ? "border-purple-600 bg-purple-50/30" : "border-slate-100 hover:border-slate-200"
                      )}>
                        <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'bank'} onChange={() => setPaymentMethod('bank')} />
                        <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", paymentMethod === 'bank' ? "border-purple-600" : "border-slate-300")}>
                          {paymentMethod === 'bank' && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 text-sm">{t('checkout.bankTransfer')}</p>
                          <p className="text-xs text-slate-500 font-medium">{t('checkout.bankTransferSubtitle')}</p>
                        </div>
                        <Lock className="w-5 h-5 text-slate-400" />
                      </label>
                    )}

                    {settings.cashOnDelivery && (
                      <label className={cn(
                        "flex items-center gap-4 p-5 border-2 rounded-3xl cursor-pointer transition-all",
                        paymentMethod === 'cod' ? "border-emerald-600 bg-emerald-50/30" : "border-slate-100 hover:border-slate-200"
                      )}>
                        <input type="radio" name="payment" className="hidden" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                        <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center", paymentMethod === 'cod' ? "border-emerald-600" : "border-slate-300")}>
                          {paymentMethod === 'cod' && <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-slate-900 text-sm">{t('checkout.cashOnDelivery')}</p>
                          <p className="text-xs text-slate-500 font-medium">{t('checkout.cashOnDeliverySubtitle')}</p>
                        </div>
                        <Truck className="w-5 h-5 text-slate-400" />
                      </label>
                    )}
                  </div>

                  {paymentMethod === 'card' && (
                    <div className="p-6 border border-slate-100 bg-slate-50/50 rounded-3xl space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      <input type="text" placeholder={t('checkout.cardNumberPlaceholder')} className="w-full px-5 py-3 bg-white border border-slate-100 rounded-2xl outline-none" />
                      <div className="grid grid-cols-2 gap-4">
                        <input type="text" placeholder={t('checkout.cardExpiryPlaceholder')} className="w-full px-5 py-3 bg-white border border-slate-100 rounded-2xl outline-none" />
                        <input type="text" placeholder={t('checkout.cardCvcPlaceholder')} className="w-full px-5 py-3 bg-white border border-slate-100 rounded-2xl outline-none" />
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex justify-between items-center">
                  <button onClick={() => setActiveStep('shipping')} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-slate-900">
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> {t('checkout.backToShipping')}
                  </button>
                  <button onClick={() => setActiveStep('review')} className="px-8 py-3.5 bg-purple-600 text-white rounded-2xl font-bold text-sm shadow-lg hover:bg-purple-700 flex items-center gap-2">
                    {t('checkout.nextReview')} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </motion.div>
            )}

            {activeStep === 'review' && (
              <motion.div key="review" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                <div className="bg-white p-12 rounded-3xl border border-slate-100 shadow-sm text-center space-y-6">
                  <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">{t('checkout.confirmOrder')}</h2>
                  <p className="text-slate-500 max-w-sm mx-auto">{t('checkout.confirmSubtitle')}</p>

                  {error && (
                    <p className="p-3 bg-rose-50 text-rose-600 text-sm font-bold rounded-xl border border-rose-100">
                      {error}
                    </p>
                  )}

                  <div className="flex gap-4 justify-center pt-4">
                    <button onClick={() => setActiveStep('payment')} className="px-8 py-3.5 bg-slate-100 text-slate-900 rounded-2xl font-bold text-sm hover:bg-slate-200">
                      {t('checkout.editPayment')}
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={placing || items.length === 0}
                      className="px-10 py-3.5 bg-purple-600 text-white rounded-2xl font-bold text-sm shadow-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      {placing && <Loader2 className="w-4 h-4 animate-spin" />}
                      {placing ? t('checkout.processing') : t('checkout.placeOrder')}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Side: Summary */}
        <div className="w-full lg:w-[400px] shrink-0">
          <div className="sticky top-28 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-slate-900">{t('checkout.orderSummary')}</h2>
            <div className="space-y-4 border-t border-slate-50 pt-6">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">
                  {cartCount === 1 ? t('checkout.subtotalItem', { count: cartCount }) : t('checkout.subtotalItems', { count: cartCount })}
                </span>
                <span className="font-bold text-slate-900">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">{t('checkout.delivery')}</span>
                <span className={cn("font-bold uppercase", shipping === 0 ? "text-emerald-500" : "text-slate-900")}>
                  {shipping === 0 ? t('checkout.deliveryFree') : formatCurrency(shipping)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">{t('checkout.estimatedTax', { taxLabel: settings.taxLabel })}</span>
                <span className="font-bold text-slate-900">{formatCurrency(tax)}</span>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-between items-end">
                <span className="text-base font-bold text-slate-900">{t('bag.total')}</span>
                <span className="text-2xl font-black text-purple-600">{formatCurrency(total)}</span>
              </div>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Truck className="w-4 h-4 text-purple-500" /> {t('checkout.arrivesEstimate')}
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Lock className="w-4 h-4 text-purple-500" /> {t('checkout.secureEncryption')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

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
  Loader2,
  Tag,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useShop } from '@/context/ShopContext';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useLocale, useT } from '@/context/LocaleContext';
import { SearchableCountrySelect } from '@/components/ui/SearchableCountrySelect';
import { SearchableCitySelect } from '@/components/ui/SearchableCitySelect';
import { COUNTRIES_ISO_LIST } from '@/lib/countries';
import { cn } from '@/lib/utils';
import type { DbAddress } from '@/lib/db/queries';

export default function CheckoutPage() {
  const { cartLines: items, cartCount, clearCart, promoCode, setPromoCode } = useShop();
  const { user } = useCustomerAuth();
  const { settings, loading, formatCurrency, refreshSettings } = useStoreSettings();
  const { locale } = useLocale();
  const t = useT();

  // Always sync latest city delivery rates from database when checkout is opened
  React.useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  const [activeStep, setActiveStep] = useState<'shipping' | 'payment' | 'review'>('shipping');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'wallet' | 'bank' | 'cod' | 'paypal'>('card');

  // Compute enabled payment methods directly from Admin store settings
  const availablePaymentMethods = React.useMemo(() => {
    const list: {
      key: 'card' | 'wallet' | 'paypal' | 'bank' | 'cod';
      title: string;
      subtitle: string;
      icon: any;
      activeColor: string;
      radioBg: string;
      badge?: React.ReactNode;
    }[] = [];

    if (settings.cards) {
      list.push({
        key: 'card',
        title: t('checkout.cardPayment'),
        subtitle: t('checkout.cardPaymentSubtitle'),
        icon: PaymentIcon,
        activeColor: 'border-purple-600 bg-purple-50/40',
        radioBg: 'bg-purple-600 border-purple-600',
      });
    }

    if (settings.wallets) {
      list.push({
        key: 'wallet',
        title: t('checkout.wallets'),
        subtitle: t('checkout.walletsSubtitle'),
        icon: PaymentIcon,
        activeColor: 'border-slate-800 bg-slate-50',
        radioBg: 'bg-slate-900 border-slate-900',
        badge: <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-black text-[11px]">Pay</span>,
      });
    }

    if (settings.paypal) {
      list.push({
        key: 'paypal',
        title: t('checkout.paypal'),
        subtitle: t('checkout.paypalSubtitle'),
        icon: null,
        activeColor: 'border-[#0070ba] bg-blue-50/40',
        radioBg: 'bg-[#0070ba] border-[#0070ba]',
        badge: <span className="text-[#0070ba] font-black italic text-lg tracking-tight">PayPal</span>,
      });
    }

    if (settings.bankTransfer) {
      list.push({
        key: 'bank',
        title: t('checkout.bankTransfer'),
        subtitle: t('checkout.bankTransferSubtitle'),
        icon: Lock,
        activeColor: 'border-purple-600 bg-purple-50/40',
        radioBg: 'bg-purple-600 border-purple-600',
      });
    }

    if (settings.cashOnDelivery) {
      list.push({
        key: 'cod',
        title: t('checkout.cashOnDelivery'),
        subtitle: t('checkout.cashOnDeliverySubtitle'),
        icon: Truck,
        activeColor: 'border-emerald-600 bg-emerald-50/40',
        radioBg: 'bg-emerald-600 border-emerald-600',
      });
    }

    // Safety fallback if no method is toggled in admin
    if (list.length === 0) {
      list.push({
        key: 'cod',
        title: t('checkout.cashOnDelivery'),
        subtitle: t('checkout.cashOnDeliverySubtitle'),
        icon: Truck,
        activeColor: 'border-emerald-600 bg-emerald-50/40',
        radioBg: 'bg-emerald-600 border-emerald-600',
      });
    }

    return list;
  }, [settings.cards, settings.wallets, settings.paypal, settings.bankTransfer, settings.cashOnDelivery, t]);

  // If currently selected method is disabled or on initial load, auto-select the first available
  React.useEffect(() => {
    if (availablePaymentMethods.length > 0) {
      const isValid = availablePaymentMethods.some((m) => m.key === paymentMethod);
      if (!isValid) {
        setPaymentMethod(availablePaymentMethods[0].key);
      }
    }
  }, [availablePaymentMethods, paymentMethod]);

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
    country: (settings.checkoutCountries?.[0]) || 'Morocco',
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

  const router = useRouter();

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
        country: settings.checkoutCountries?.[0] || 'Morocco',
      }));
    } else {
      const addr = addresses.find(a => a.id === id);
      if (addr) applyAddress(addr);
    }
  };

  const validateShipping = () => {
    const required = ['firstName', 'lastName', 'address', 'city', 'country', 'phone'];
    if (!user) required.push('email');

    const fieldLabels: Record<string, string> = {
      firstName: t('checkout.firstName'),
      lastName: t('checkout.lastName'),
      address: t('checkout.shippingAddress'),
      city: t('checkout.city'),
      country: t('checkout.country'),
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
  const resolvedCityRate = React.useMemo(() => {
    const rawCity = (formData.city || '').trim();
    if (!rawCity) return null;
    const cityNameLower = rawCity.toLowerCase();
    const rates = (settings.cityDeliveryRates || {}) as Record<string, number>;

    // 1. Direct key match (e.g. "Rabat")
    if (rates[rawCity] !== undefined) return Number(rates[rawCity]);

    // 2. Country:City match (e.g. "Morocco:Rabat")
    if (formData.country && rates[`${formData.country}:${rawCity}`] !== undefined) {
      return Number(rates[`${formData.country}:${rawCity}`]);
    }

    // 3. Case-insensitive lookup (exact or prefixed)
    for (const [key, val] of Object.entries(rates)) {
      const keyLower = key.trim().toLowerCase();
      if (
        keyLower === cityNameLower ||
        keyLower.endsWith(`:${cityNameLower}`) ||
        cityNameLower.endsWith(`:${keyLower}`)
      ) {
        return Number(val);
      }
    }

    return Number(settings.standardRate) || 0;
  }, [formData.city, formData.country, settings.cityDeliveryRates, settings.standardRate]);

  // When a city is selected, strictly use its rate from database City Delivery Rates
  const baseShipping = resolvedCityRate !== null
    ? resolvedCityRate
    : (Number(settings.standardRate) || 0);

  const [codeInput, setCodeInput] = useState(promoCode || '');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountAmount: number;
    freeShipping: boolean;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  const validatePromo = React.useCallback(
    async (rawCode: string, silent = false) => {
      const clean = rawCode.trim().toUpperCase();
      if (!clean || items.length === 0) {
        setAppliedPromo(null);
        if (!clean) setPromoCode('');
        return;
      }
      setValidatingPromo(true);
      if (!silent) setPromoError(null);
      try {
        const res = await fetch('/api/discounts/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: clean,
            items: items.map((item) => ({ productId: item.id, price: item.price, qty: item.quantity })),
            shipping: baseShipping,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.valid) {
          setAppliedPromo(null);
          setPromoCode('');
          setPromoError(data.error || 'Invalid discount code.');
        } else {
          setPromoCode(data.discount.code);
          setCodeInput(data.discount.code);
          setPromoError(null);
          setAppliedPromo({
            code: data.discount.code,
            discountAmount: Number(data.discountAmount || 0),
            freeShipping: Boolean(data.freeShipping),
          });
        }
      } catch {
        if (!silent) setPromoError('Could not validate discount code.');
      } finally {
        setValidatingPromo(false);
      }
    },
    [items, baseShipping, setPromoCode]
  );

  React.useEffect(() => {
    if (promoCode && items.length > 0) {
      void validatePromo(promoCode, true);
    } else if (items.length === 0) {
      setAppliedPromo(null);
    }
  }, [promoCode, items, baseShipping, validatePromo]);

  const handleRemovePromo = () => {
    setPromoCode('');
    setCodeInput('');
    setAppliedPromo(null);
    setPromoError(null);
  };

  const shipping = appliedPromo?.freeShipping ? 0 : baseShipping;
  const discountAmount = appliedPromo && !appliedPromo.freeShipping ? appliedPromo.discountAmount : 0;
  const taxableSubtotal = Math.max(0, subtotal - discountAmount);
  const isTaxEnabled = settings.enableTax !== false && settings.taxRate > 0;
  const tax = isTaxEnabled && !settings.pricesIncludeTax ? taxableSubtotal * (settings.taxRate / 100) : 0;
  const total = subtotal === 0 ? 0 : Math.max(0, taxableSubtotal + shipping + tax);

  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      setError(t('bag.empty') || 'Your shopping bag is empty.');
      return;
    }

    const email = (formData.email || user?.email || '').trim();
    if (!email) {
      setError(t('checkout.errorFill', { field: t('checkout.emailAddress') }));
      setActiveStep('shipping');
      return;
    }

    const phone = (formData.phone || user?.phone || '').trim();
    if (!phone) {
      setError(t('checkout.errorFill', { field: t('checkout.phone') }));
      setActiveStep('shipping');
      return;
    }

    setPlacing(true);
    setError(null);

    const paymentLabel =
      paymentMethod === 'card'
        ? 'Credit Card'
        : paymentMethod === 'paypal'
        ? 'PayPal'
        : paymentMethod === 'bank'
        ? 'Bank Transfer'
        : paymentMethod === 'wallet'
        ? 'Digital Wallet'
        : 'Cash on Delivery';

    const payload = {
      items: items.map((item) => ({
        productId: item.id,
        variant: item.submeta || '',
        qty: item.quantity,
      })),
      customer: {
        name: `${formData.firstName} ${formData.lastName}`.trim() || user?.name || 'Customer',
        email,
        phone,
      },
      shippingAddress: [
        `${formData.firstName} ${formData.lastName}`.trim() || user?.name || 'Customer',
        formData.address || 'Standard Delivery',
        formData.city || '',
        formData.country || 'Morocco',
      ],
      shipping: baseShipping,
      discountCode: appliedPromo?.code,
      paymentMethod: paymentLabel,
      customerId: user?.id,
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

      // Success: Clear cart & navigate to order confirmation
      clearCart();
      router.push(`/order-confirmation?ref=${data.order.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to complete order.');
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
                      {settings.checkoutCountries && settings.checkoutCountries.length === 1 ? (
                        (() => {
                          const countryName = settings.checkoutCountries[0];
                          const countryItem = COUNTRIES_ISO_LIST.find(
                            (c) => c.name.toLowerCase() === countryName.toLowerCase()
                          );
                          return (
                            <div className="w-full px-5 py-3 bg-slate-100 border border-slate-200 rounded-2xl flex items-center gap-3 text-sm font-semibold text-slate-700">
                              <span className="text-xl leading-none shrink-0">{countryItem?.flag || '🌍'}</span>
                              <span>{countryName}</span>
                            </div>
                          );
                        })()
                      ) : (
                        <SearchableCountrySelect
                          value={formData.country}
                          onChange={(val) => setFormData({ ...formData, country: val, city: '' })}
                          locale={locale}
                          placeholder={t('checkout.selectCountry')}
                          allowedCountries={
                            settings.checkoutCountries && settings.checkoutCountries.length > 0
                              ? settings.checkoutCountries
                              : undefined
                          }
                          required
                        />
                      )}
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
                    <div className="sm:col-span-2 space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase">{t('checkout.city')} <span className="text-rose-500">*</span></label>
                      <SearchableCitySelect
                        country={formData.country}
                        value={formData.city}
                        onChange={(city) => setFormData({ ...formData, city })}
                        cityRates={settings.cityDeliveryRates}
                        formatRate={(rate) => formatCurrency(rate)}
                        placeholder={t('checkout.selectCity')}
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
                    {availablePaymentMethods.map((method) => {
                      const isSelected = paymentMethod === method.key;
                      const Icon = method.icon;

                      return (
                        <label
                          key={method.key}
                          className={cn(
                            'flex items-center gap-4 p-5 border-2 rounded-3xl cursor-pointer transition-all',
                            isSelected
                              ? method.activeColor
                              : 'border-slate-100 hover:border-slate-200 bg-white'
                          )}
                        >
                          <input
                            type="radio"
                            name="payment"
                            className="hidden"
                            checked={isSelected}
                            onChange={() => setPaymentMethod(method.key)}
                          />
                          <div
                            className={cn(
                              'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                              isSelected ? 'border-purple-600' : 'border-slate-300'
                            )}
                          >
                            {isSelected && (
                              <div
                                className={cn(
                                  'w-2.5 h-2.5 rounded-full',
                                  method.radioBg.split(' ')[0] || 'bg-purple-600'
                                )}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-slate-900 text-sm">{method.title}</p>
                            <p className="text-xs text-slate-500 font-medium">{method.subtitle}</p>
                          </div>
                          {method.badge ? (
                            method.badge
                          ) : Icon ? (
                            <Icon className="w-5 h-5 text-slate-400 shrink-0" />
                          ) : null}
                        </label>
                      );
                    })}
                  </div>

                  {/* Contextual Payment Details */}
                  {paymentMethod === 'card' && settings.cards && (
                    <div className="p-6 border border-slate-100 bg-slate-50/50 rounded-3xl space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      <input
                        type="text"
                        placeholder={t('checkout.cardNumberPlaceholder')}
                        className="w-full px-5 py-3 bg-white border border-slate-100 rounded-2xl outline-hidden focus:ring-2 focus:ring-purple-600/20"
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder={t('checkout.cardExpiryPlaceholder')}
                          className="w-full px-5 py-3 bg-white border border-slate-100 rounded-2xl outline-hidden focus:ring-2 focus:ring-purple-600/20"
                        />
                        <input
                          type="text"
                          placeholder={t('checkout.cardCvcPlaceholder')}
                          className="w-full px-5 py-3 bg-white border border-slate-100 rounded-2xl outline-hidden focus:ring-2 focus:ring-purple-600/20"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'cod' && (
                    <div className="p-5 border border-emerald-100 bg-emerald-50/50 rounded-3xl space-y-2 animate-in fade-in duration-300">
                      <div className="flex items-center gap-3">
                        <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
                        <p className="text-xs font-bold text-emerald-900">
                          {t('checkout.cashOnDeliverySubtitle')}
                        </p>
                      </div>
                      {settings.codInstructions && (
                        <p className="text-[11.5px] font-medium text-emerald-700/90 pl-8">
                          {settings.codInstructions}
                        </p>
                      )}
                    </div>
                  )}

                  {paymentMethod === 'bank' && (
                    <div className="p-5 border border-purple-100 bg-purple-50/50 rounded-3xl space-y-3 animate-in fade-in duration-300">
                      <div className="flex items-center gap-3">
                        <Lock className="w-5 h-5 text-purple-600 shrink-0" />
                        <p className="text-xs font-bold text-purple-900">
                          {t('checkout.bankTransferSubtitle')}
                        </p>
                      </div>
                      {(settings.bankName || settings.bankAccountNumber) && (
                        <div className="rounded-2xl border border-purple-100 bg-white/90 p-3.5 text-xs text-slate-700 space-y-1.5 font-mono ml-8">
                          {settings.bankName && <div><span className="font-sans font-bold text-slate-500">Bank:</span> {settings.bankName}</div>}
                          {settings.bankAccountName && <div><span className="font-sans font-bold text-slate-500">Beneficiary:</span> {settings.bankAccountName}</div>}
                          {settings.bankAccountNumber && <div><span className="font-sans font-bold text-slate-500">RIB / IBAN:</span> {settings.bankAccountNumber}</div>}
                          {settings.bankSwiftCode && <div><span className="font-sans font-bold text-slate-500">SWIFT/BIC:</span> {settings.bankSwiftCode}</div>}
                        </div>
                      )}
                      {settings.bankInstructions && (
                        <p className="text-[11px] font-medium text-purple-700 pl-8">
                          {settings.bankInstructions}
                        </p>
                      )}
                    </div>
                  )}

                  {paymentMethod === 'paypal' && (
                    <div className="p-5 border border-blue-100 bg-blue-50/50 rounded-3xl flex items-center gap-3 animate-in fade-in duration-300">
                      <ShieldCheck className="w-5 h-5 text-[#0070ba] shrink-0" />
                      <p className="text-xs font-bold text-blue-900">
                        {t('checkout.paypalSubtitle')}
                      </p>
                    </div>
                  )}

                  {paymentMethod === 'wallet' && (
                    <div className="p-5 border border-slate-200 bg-slate-50/80 rounded-3xl flex items-center gap-3 animate-in fade-in duration-300">
                      <PaymentIcon className="w-5 h-5 text-slate-700 shrink-0" />
                      <p className="text-xs font-bold text-slate-800">
                        {t('checkout.walletsSubtitle')}
                      </p>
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
                <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-xs">
                      <ShieldCheck className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-900">{t('checkout.confirmOrder')}</h2>
                    <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto">{t('checkout.confirmSubtitle')}</p>
                  </div>

                  {error && (
                    <p className="p-4 bg-rose-50 text-rose-600 text-xs font-bold rounded-2xl border border-rose-100 text-center animate-in fade-in">
                      {error}
                    </p>
                  )}

                  {items.length === 0 ? (
                    <div className="p-6 bg-slate-50 rounded-2xl text-center space-y-3">
                      <p className="text-sm font-bold text-slate-600">{t('bag.empty') || 'Your shopping bag is currently empty.'}</p>
                      <Link href="/" className="inline-block px-6 py-2.5 bg-purple-600 text-white rounded-xl text-xs font-bold hover:bg-purple-700">
                        {t('bag.startShopping') || 'Explore Products'}
                      </Link>
                    </div>
                  ) : (
                    <div className="bg-slate-50/70 rounded-2xl p-5 border border-slate-100 space-y-3 text-xs">
                      <div className="flex justify-between items-start pb-3 border-b border-slate-200/60">
                        <span className="font-bold text-slate-500">{t('checkout.shippingAddress')}:</span>
                        <span className="font-bold text-slate-900 text-right rtl:text-left max-w-[240px]">
                          {formData.firstName} {formData.lastName}<br />
                          {formData.address}, {formData.city}, {formData.country}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
                        <span className="font-bold text-slate-500">{t('checkout.phone')}:</span>
                        <span className="font-bold text-slate-900">{formData.phone}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-500">{t('checkout.stepPayment')}:</span>
                        <span className="font-bold text-purple-600 uppercase tracking-wide">
                          {paymentMethod === 'card'
                            ? t('checkout.cardPayment')
                            : paymentMethod === 'paypal'
                            ? t('checkout.paypal')
                            : paymentMethod === 'bank'
                            ? t('checkout.bankTransfer')
                            : paymentMethod === 'wallet'
                            ? t('checkout.wallets')
                            : t('checkout.cashOnDelivery')}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveStep('payment')}
                      className="px-6 py-3.5 bg-slate-100 text-slate-900 rounded-2xl font-bold text-xs hover:bg-slate-200 transition-colors"
                    >
                      {t('checkout.editPayment')}
                    </button>
                    <button
                      type="button"
                      onClick={handlePlaceOrder}
                      disabled={placing || items.length === 0}
                      className="px-8 py-3.5 bg-purple-600 text-white rounded-2xl font-black text-xs shadow-lg hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all cursor-pointer"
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

            {/* Product items in checkout bag with delivery status label */}
            {items.length > 0 && (
              <div className="space-y-3">
                <div className="max-h-48 overflow-y-auto space-y-2.5 pr-1 divide-y divide-slate-100/80">
                  {items.map((item, idx) => (
                    <div key={`${item.id}-${idx}`} className="flex items-center gap-3 pt-2.5 first:pt-0">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0 bg-slate-50"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-400 font-medium">
                          {t('checkout.qty', { qty: item.quantity })} · {formatCurrency(item.price)}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100/80">
                            <Truck className="w-3 h-3 text-purple-600" />
                            {formData.city
                              ? (shipping === 0 ? t('checkout.freeDelivery') : `${formData.city}: ${formatCurrency(shipping)}`)
                              : t('product.deliveryAtCheckout')}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4 border-t border-slate-50 pt-6">
              {/* Promo code input */}
              <div className="pb-2">
                {appliedPromo ? (
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-black text-emerald-800">
                        <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-mono">{appliedPromo.code}</span>
                      </p>
                      <p className="text-[11px] font-medium text-emerald-700">
                        {appliedPromo.freeShipping
                          ? t('bag.freeShippingApplied')
                          : t('bag.discountApplied', { amount: formatCurrency(discountAmount) })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      aria-label="Remove promo code"
                      className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void validatePromo(codeInput);
                          }
                        }}
                        placeholder={t('bag.promoCode') || 'Promo code'}
                        disabled={items.length === 0 || validatingPromo}
                        className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() => void validatePromo(codeInput)}
                        disabled={items.length === 0 || !codeInput.trim() || validatingPromo}
                        className="bg-slate-900 text-white px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1.5"
                      >
                        {validatingPromo && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {t('bag.apply') || 'Apply'}
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] font-bold text-rose-600 px-1">{promoError}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500 font-medium">
                  {cartCount === 1 ? t('checkout.subtotalItem', { count: cartCount }) : t('checkout.subtotalItems', { count: cartCount })}
                </span>
                <span className="font-bold text-slate-900">{formatCurrency(subtotal)}</span>
              </div>
              {appliedPromo && discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-emerald-600 font-bold">
                    {t('bag.discount')} ({appliedPromo.code})
                  </span>
                  <span className="font-bold text-emerald-600">−{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm items-center">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">{t('checkout.delivery')}</span>
                  {formData.city && (
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-md border border-purple-100">
                      {formData.city}
                    </span>
                  )}
                </div>
                <span className={cn("font-bold", shipping === 0 ? "text-emerald-500 uppercase" : "text-slate-900")}>
                  {formData.city
                    ? (shipping === 0 ? t('checkout.deliveryFree') : formatCurrency(shipping))
                    : (settings.standardRate > 0 ? t('checkout.deliveryStandard', { amount: formatCurrency(settings.standardRate) }) : t('checkout.deliveryFree'))}
                </span>
              </div>
              {isTaxEnabled && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">{t('checkout.estimatedTax', { taxLabel: settings.taxLabel })}</span>
                  <span className="font-bold text-slate-900">
                    {settings.pricesIncludeTax ? t('bag.free') || 'Included' : formatCurrency(tax)}
                  </span>
                </div>
              )}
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

'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import type { StoreSettings } from '@/lib/db/queries';
import { setFormatSettings, formatCurrency as formatCurrencyRaw, formatNumber as formatNumberRaw, getCurrencySymbol as getCurrencySymbolRaw } from '@/lib/format';

interface StoreSettingsContextType {
  settings: StoreSettings;
  loading: boolean;
  formatCurrency: (value: number) => string;
  formatNumber: (value: number) => string;
  getCurrencySymbol: () => string;
}

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'VegasTech',
  tagline: 'Everything you need, delivered fast',
  supportEmail: 'help@novashop.com',
  supportPhone: '+62 812 3456 7890',
  currency: 'USD',
  locale: 'en-US',
  timezone: 'Asia/Jakarta',
  weightUnit: 'kg',
  address: '',
  baseUrl: '',
  maintenance: false,
  guestCheckout: true,
  reviewsRequireApproval: true,
  stockThreshold: 20,
  outOfStockBehaviour: 'hide-buy-button',
  freeShippingThreshold: 50,
  standardRate: 4.99,
  expressRate: 9.99,
  localPickup: true,
  internationalShipping: true,
  cards: true,
  wallets: true,
  bankTransfer: true,
  cashOnDelivery: false,
  paypal: false,
  captureMode: 'immediate',
  enableTax: true,
  pricesIncludeTax: false,
  taxRate: 11,
  taxLabel: 'VAT',
  taxByDestination: true,
  stripePublishableKey: '',
  stripeSecretKey: '',
  cardGatewayMode: 'test',
  paypalClientId: '',
  paypalSecret: '',
  paypalMode: 'sandbox',
  bankName: '',
  bankAccountName: '',
  bankAccountNumber: '',
  bankSwiftCode: '',
  bankInstructions: 'Please include your Order ID as the transfer reference.',
  codFee: 0,
  codMaxLimit: 5000,
  codInstructions: 'Please prepare the exact cash amount upon delivery.',
  walletMerchantId: '',
  emailOrderConfirmation: true,
  emailShipping: true,
  emailReviewRequest: true,
  emailAbandonedBag: true,
  emailNewOrderAdmin: true,
  newOrderAdminRecipients: [],
  pushLowStock: true,
  pushNewOrder: true,
  dailyDigest: false,
  digestEmail: 'ops@novashop.com',
  twoFactorRequired: false,
  sessionTimeout: 30,
  passwordMinLength: 12,
  aiProvider: 'openai',
  openaiKey: '',
  openaiModel: 'gpt-4o',
  googleAiKey: '',
  googleAiModel: 'gemini-1.5-flash',
  openrouterKey: '',
  openrouterModel: 'google/gemini-flash-1.5-8b:free',
  ga4: '',
  gtm: '',
  gscToken: '',
  adsense: '',
  adsenseAutoAds: false,
  merchantCenterId: '',
  recaptchaSiteKey: '',
  metaPixel: '',
  facebookDomainVerify: '',
  tiktokPixel: '',
  pinterestTag: '',
  snapPixel: '',
  clarity: '',
  hotjar: '',
  bingVerify: '',
  plausibleDomain: '',
  mailchimpKey: '',
  mailchimpListId: '',
  chatProvider: 'none',
  chatAppId: '',
  whatsapp: '',
  verificationTags: [],
  customHead: '',
  customBodyEnd: '',
  showHeroBanner: true,
  showTrustBadges: true,
  showCategories: true,
  showPromoCards: true,
  showBestDeals: true,
  showRecommended: true,
  showAppDownload: true,
  showTestimonials: true,
  showNewsletter: true,
  checkoutCountries: ['Morocco'],
  cityDeliveryRates: {},
  socialLinks: [],
  logoUrl: '',
  seoTitle: '',
  seoDescription: '',
};

interface StoreSettingsContextType {
  settings: StoreSettings;
  loading: boolean;
  formatCurrency: (value: number) => string;
  formatNumber: (value: number) => string;
  getCurrencySymbol: () => string;
  refreshSettings: () => Promise<void>;
}

const StoreSettingsContext = createContext<StoreSettingsContextType | undefined>(undefined);

export function StoreSettingsProvider({
  children,
  initialSettings
}: {
  children: React.ReactNode;
  initialSettings?: StoreSettings;
}) {
  const [settings, setSettings] = useState<StoreSettings>(initialSettings || DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(!initialSettings);

  // Apply formatting settings as soon as we have them.
  // This must run on both server (for SSR) and client (for hydration).
  setFormatSettings(settings.currency, settings.locale);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load settings');
      const data = await res.json();
      if (data.settings) {
        setSettings(data.settings);
        setFormatSettings(data.settings.currency, data.settings.locale);
      }
    } catch (err) {
      console.error('Error loading store settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Refresh on mount to ensure fresh database values (rates, checkout options, etc.)
    void refreshSettings();

    const handleUpdate = () => {
      void refreshSettings();
    };

    window.addEventListener('store-settings-updated', handleUpdate);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'store-settings-updated') {
        void refreshSettings();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('store-settings-updated', handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshSettings]);

  const formatCurrency = useCallback((value: number) => {
    return formatCurrencyRaw(value, settings.currency, settings.locale);
  }, [settings.currency, settings.locale]);

  const formatNumber = useCallback((value: number) => {
    return formatNumberRaw(value, settings.locale);
  }, [settings.locale]);

  const getCurrencySymbol = useCallback(() => {
    return getCurrencySymbolRaw(settings.currency, settings.locale);
  }, [settings.currency, settings.locale]);

  const value = useMemo(() => ({
    settings,
    loading,
    formatCurrency,
    formatNumber,
    getCurrencySymbol,
    refreshSettings
  }), [settings, loading, formatCurrency, formatNumber, getCurrencySymbol, refreshSettings]);

  return (
    <StoreSettingsContext.Provider value={value}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  const context = useContext(StoreSettingsContext);
  if (!context) throw new Error('useStoreSettings must be used within StoreSettingsProvider');
  return context;
}

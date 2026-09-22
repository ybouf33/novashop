'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Eye,
  Facebook,
  Ghost,
  Globe,
  Image,
  Instagram,
  KeyRound,
  Landmark,
  Layers,
  LayoutGrid,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Music2,
  Pin,
  Plug,
  Plus,
  Receipt,
  RotateCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Twitter,
  Upload,
  UserCog,
  Users,
  Youtube,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  FormField,
  Modal,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
  type BadgeTone,
} from '@/components/admin/ui/AdminUI';
import { ADMIN_USERS, type AdminRole, type AdminUser } from '@/lib/admin/data';
import { COUNTRIES_ISO_LIST, PRESET_CITIES_BY_COUNTRY } from '@/lib/countries';
import { formatCurrency, formatDate, getCurrencySymbol } from '@/lib/format';
import { cn } from '@/lib/utils';
import { generateStoreSeoWithPuter } from '@/lib/puter';

type TabKey =
  | 'general'
  | 'sections'
  | 'store'
  | 'shipping'
  | 'payments'
  | 'taxes'
  | 'notifications'
  | 'users'
  | 'security'
  | 'email'
  | 'social'
  | 'languages';

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'general', label: 'General', icon: Building2 },
  { key: 'sections', label: 'Homepage Sections', icon: LayoutGrid },
  { key: 'store', label: 'Store', icon: Store },
  { key: 'languages', label: 'Languages', icon: Globe },
  { key: 'email', label: 'Email (SMTP)', icon: Mail },
  { key: 'social', label: 'Social Auth', icon: KeyRound },
  { key: 'shipping', label: 'Shipping', icon: Truck },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'taxes', label: 'Taxes', icon: Receipt },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'users', label: 'Users & Roles', icon: Users },
  { key: 'security', label: 'Security', icon: ShieldCheck },
];

const ROLE_TONE: Record<AdminRole, BadgeTone> = {
  Owner: 'purple',
  Admin: 'sky',
  Editor: 'emerald',
  Support: 'amber',
};

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<TabKey>('general');
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);

  /** What each role can do, shown under Users & Roles. */
  const roleAbilities = useMemo<Record<AdminRole, string>>(
    () => ({
      Owner: 'Everything, including billing, integrations and removing other admins.',
      Admin: 'Products, orders, customers, discounts and content. Cannot change billing.',
      Editor: 'Products, categories, media and blog posts. No access to orders or customers.',
      Support: `Orders, customers and reviews, read-mostly with refunds up to ${formatCurrency(200).replace(/\.00$/, '')}.`,
    }),
    []
  );

  // SMTP Settings State
  const [smtp, setSmtp] = useState({
    host: '',
    port: 587,
    user: '',
    pass: '',
    fromName: 'VegasTech Support',
    fromEmail: '',
    secure: false,
  });
  const [smtpLoading, setSmtpLoading] = useState(true);
  const [testRecipient, setTestRecipient] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  const [smtpDirty, setSmtpDirty] = useState(false);

  // Social Auth Settings State
  const [social, setSocial] = useState({
    googleEnabled: false,
    googleClientId: '',
    googleClientSecret: '',
    appleEnabled: false,
    appleClientId: '',
    appleTeamId: '',
    appleKeyId: '',
    applePrivateKey: '',
  });
  const [socialLoading, setSocialLoading] = useState(true);
  const [socialDirty, setSocialDirty] = useState(false);

  useEffect(() => {
    async function loadSmtp() {
      try {
        const res = await fetch('/api/admin/settings/smtp', { cache: 'no-store' });
        if (!res.ok) throw new Error(`Failed to load SMTP settings: ${res.statusText}`);
        const data = await res.json();
        if (data.settings) setSmtp(data.settings);
      } catch (err) {
        console.error('Error loading SMTP settings:', err);
      } finally {
        setSmtpLoading(false);
      }
    }
    void loadSmtp();

    async function loadSocial() {
      try {
        const res = await fetch('/api/admin/settings/social-auth', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`Failed to load social auth settings: ${res.statusText}`);
        }
        const data = await res.json();
        if (data.settings) setSocial(data.settings);
      } catch (err) {
        console.error('Error loading social auth settings:', err);
      } finally {
        setSocialLoading(false);
      }
    }
    void loadSocial();

    async function loadGeneral() {
      try {
        const res = await fetch('/api/admin/settings/general', { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to load general settings');
        const data = await res.json();
        if (data.settings) setForm(data.settings);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    void loadGeneral();
  }, []);

  const [form, setForm] = useState({
    storeName: 'VegasTech',
    tagline: 'Everything you need, delivered fast',
    supportEmail: 'help@novashop.com',
    supportPhone: '+62 812 3456 7890',
    currency: 'USD',
    locale: 'en-US',
    timezone: 'Asia/Jakarta',
    weightUnit: 'kg',
    address: 'Jl. Sudirman Kav. 52-53, Jakarta 12190, Indonesia',
    maintenance: false,
    guestCheckout: true,
    reviewsRequireApproval: true,
    stockThreshold: '20',
    outOfStockBehaviour: 'hide-buy-button',
    freeShippingThreshold: '50',
    standardRate: '4.99',
    expressRate: '9.99',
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
    taxRate: '11',
    taxLabel: 'VAT',
    taxByDestination: true,
    stripePublishableKey: '',
    stripeSecretKey: '',
    cardGatewayMode: 'test' as 'test' | 'live',
    paypalClientId: '',
    paypalSecret: '',
    paypalMode: 'sandbox' as 'sandbox' | 'live',
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    bankSwiftCode: '',
    bankInstructions: 'Please include your Order ID as the transfer reference.',
    codFee: '0',
    codMaxLimit: '5000',
    codInstructions: 'Please prepare the exact cash amount upon delivery.',
    walletMerchantId: '',
    emailOrderConfirmation: true,
    emailShipping: true,
    emailReviewRequest: true,
    emailAbandonedBag: true,
    pushLowStock: true,
    pushNewOrder: true,
    dailyDigest: false,
    digestEmail: 'ops@novashop.com',
    twoFactorRequired: false,
    sessionTimeout: '30',
    passwordMinLength: '12',
    aiProvider: 'openai',
    openaiKey: '',
    openaiModel: 'gpt-4o',
    googleAiKey: '',
    googleAiModel: 'gemini-1.5-flash',
    openrouterKey: '',
    openrouterModel: 'google/gemini-flash-1.5-8b:free',
    showHeroBanner: true,
    showTrustBadges: true,
    showCategories: true,
    showPromoCards: true,
    showBestDeals: true,
    showRecommended: true,
    showAppDownload: true,
    showTestimonials: true,
    showNewsletter: true,
    emailNewOrderAdmin: false,
    newOrderAdminRecipients: [] as string[],
    baseUrl: '',
    socialLinks: [] as { platform: string; url: string }[],
    logoUrl: '',
    seoTitle: '',
    seoDescription: '',
    checkoutCountries: ['Morocco'] as string[],
    cityDeliveryRates: {} as Record<string, number>,
  });

  const [expandedCountries, setExpandedCountries] = useState<Record<string, boolean>>({ Morocco: true });
  const [citySearchByCountry, setCitySearchByCountry] = useState<Record<string, string>>({});
  const [bulkRateByCountry, setBulkRateByCountry] = useState<Record<string, string>>({});
  const [customCityByCountry, setCustomCityByCountry] = useState<Record<string, string>>({});

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setSaved(false);
  };

  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>('Support');
  const [inviting, setInviting] = useState(false);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const [removing, setRemoving] = useState<any | null>(null);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Puter AI SEO State
  const [seoAiModalOpen, setSeoAiModalOpen] = useState(false);
  const [seoAiIdea, setSeoAiIdea] = useState('');
  const [seoAiGenerating, setSeoAiGenerating] = useState(false);
  const [seoAiError, setSeoAiError] = useState<string | null>(null);

  const handleGenerateSeoWithAi = async () => {
    if (!seoAiIdea.trim()) return;
    setSeoAiGenerating(true);
    setSeoAiError(null);
    try {
      const result = await generateStoreSeoWithPuter(
        seoAiIdea.trim(),
        form.storeName || 'VegasTech',
        form.tagline
      );
      if (result.title) set('seoTitle', result.title);
      if (result.description) set('seoDescription', result.description);
      if (result.tagline && (!form.tagline || form.tagline === 'Everything you need, delivered fast')) {
        set('tagline', result.tagline);
      }
      setSeoAiModalOpen(false);
      setSeoAiIdea('');
    } catch (err: any) {
      console.error('Failed to generate SEO with Puter:', err);
      setSeoAiError(err?.message || 'Failed to generate SEO content with Puter AI.');
    } finally {
      setSeoAiGenerating(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!file) return;
    setLogoUploading(true);
    setLogoError(null);
    try {
      const fd = new FormData();
      fd.append('files', file);
      fd.append('folder', 'branding');
      fd.append('itemName', 'store-logo');
      const res = await fetch('/api/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.media?.[0]?.url) {
        set('logoUrl', data.media[0].url);
      } else {
        setLogoError(data.error || data.rejected?.[0]?.reason || 'Failed to upload logo.');
      }
    } catch {
      setLogoError('Upload failed. The file may be too large.');
    } finally {
      setLogoUploading(false);
    }
  };

  const isOwner = currentUser?.role === 'Owner';

  const activeTab = useMemo(() => TABS.find((entry) => entry.key === tab) ?? TABS[0], [tab]);

  const loadCurrentUser = async () => {
    try {
      const res = await fetch('/api/auth/admin/me');
      const data = await res.json();
      if (data.user) setCurrentUser(data.user);
    } catch (err) {
      console.error('Failed to load current admin user:', err);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } catch (err) {
      console.error('Failed to load admin users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  const loadInvitations = async () => {
    setInvitationsLoading(true);
    try {
      const res = await fetch('/api/admin/users/invitation/list');
      const data = await res.json();
      if (data.invitations) setInvitations(data.invitations);
    } catch (err) {
      console.error('Failed to load invitations:', err);
    } finally {
      setInvitationsLoading(false);
    }
  };

  useEffect(() => {
    void loadCurrentUser();
    void loadUsers();
    void loadInvitations();
  }, []);

  const handleInvite = async () => {
    if (!inviteEmail) return;
    setInviting(true);
    try {
      const res = await fetch('/api/admin/users/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send invitation');

      if (data.warning) {
        alert(`${data.warning}\n\nInvitation Link:\n${data.inviteUrl}`);
      } else {
        alert(`Invitation successfully sent to ${inviteEmail} as ${data.role || inviteRole}!`);
      }
      setInviteOpen(false);
      setInviteEmail('');
      void loadInvitations();
    } catch (err: any) {
      alert(err.message || 'Failed to send invitation');
    } finally {
      setInviting(false);
    }
  };

  const handleResendInvitation = async (email: string) => {
    setResendingEmail(email);
    try {
      const res = await fetch('/api/admin/users/invitation/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resend invitation');

      if (data.warning) {
        alert(`${data.warning}\n\nRenewed Link:\n${data.inviteUrl}`);
      } else {
        alert(`Invitation successfully resent to ${email}!`);
      }
      void loadInvitations();
    } catch (err: any) {
      alert(err.message || 'Failed to resend invitation');
    } finally {
      setResendingEmail(null);
    }
  };

  const handleDeleteInvitation = async (email: string) => {
    if (!confirm('Are you sure you want to delete this invitation?')) return;
    try {
      const res = await fetch(`/api/admin/users/invitation?email=${email}`, { method: 'DELETE' });
      if (res.ok) {
        void loadInvitations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveUser = async (id: number) => {
    if (!confirm('Are you sure you want to remove this user?')) return;
    try {
      const res = await fetch(`/api/admin/users?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        void loadUsers();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const save = async () => {
    try {
      const res = await fetch('/api/admin/settings/general', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save general settings');
      }
      const data = await res.json();
      if (data.settings) {
        setForm(data.settings);
        setSaved(true);
        setDirty(false);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('store-settings-updated'));
          localStorage.setItem('store-settings-updated', String(Date.now()));
        }
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to save settings.');
    }
  };

  const saveSmtp = async () => {
    try {
      const res = await fetch('/api/admin/settings/smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(smtp),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to save SMTP settings: ${res.statusText}`);
      }
      const data = await res.json();
      if (data.settings) {
        setSmtp(data.settings);
        setSmtpDirty(false);
        setSaved(true);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message);
    }
  };

  const saveSocial = async () => {
    try {
      const res = await fetch('/api/admin/settings/social-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(social),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to save social auth settings: ${res.statusText}`);
      }
      const data = await res.json();
      if (data.settings) {
        setSocial(data.settings);
        setSocialDirty(false);
        setSaved(true);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message);
    }
  };

  const testSmtp = async () => {
    if (!testRecipient) return alert('Enter a recipient email first.');
    setTestingEmail(true);
    try {
      const res = await fetch('/api/admin/settings/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: testRecipient }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to send test email: ${res.statusText}`);
      }
      const data = await res.json();
      if (data.ok) {
        alert(`Test email sent!\n\nMessage ID: ${data.messageId}\nServer Response: ${data.response}`);
      } else throw new Error(data.error);
    } catch (err: any) {
      alert(`Failed to send test email: ${err.message}`);
    } finally {
      setTestingEmail(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Settings"
        subtitle="Store configuration, payments, taxes, team access and security."
        actions={
          tab === 'email' ? (
            <button type="button" onClick={saveSmtp} disabled={!smtpDirty} className={cn(adminButton.primary, !smtpDirty && 'opacity-50')}>
              <Save className="h-4 w-4" />
              Save SMTP
            </button>
          ) : tab === 'social' ? (
            <button type="button" onClick={saveSocial} disabled={!socialDirty} className={cn(adminButton.primary, !socialDirty && 'opacity-50')}>
              <Save className="h-4 w-4" />
              Save Social
            </button>
          ) : (
            <button type="button" onClick={save} disabled={!dirty} className={cn(adminButton.primary, !dirty && 'opacity-50')}>
              <Save className="h-4 w-4" />
              Save changes
            </button>
          )
        }
      />

      {saved && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold leading-relaxed text-emerald-800">
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          Settings saved successfully to the database.
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-[220px_1fr]">
        {/* Tab rail: a scrollable pill row on phones, a vertical list from lg. */}
        <nav
          aria-label="Settings sections"
          className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 lg:mx-0 lg:flex-col lg:gap-1 lg:px-0"
        >
          {TABS.map((entry) => {
            const Icon = entry.icon;
            const active = tab === entry.key;
            return (
              <button
                key={entry.key}
                type="button"
                onClick={() => setTab(entry.key)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-bold transition-colors lg:w-full',
                  active
                    ? 'bg-purple-600 text-white lg:bg-purple-50 lg:text-purple-700'
                    : 'border border-slate-200 bg-white text-slate-500 hover:text-purple-600 lg:border-0 lg:bg-transparent'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {entry.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-3">
          {tab === 'general' && (
            <>
              <AdminCard title="Store details" subtitle="Shown in the storefront header, footer and emails.">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <FormField label="Store name" required>
                    <input
                      value={form.storeName}
                      onChange={(event) => set('storeName', event.target.value)}
                      className={adminInput}
                    />
                  </FormField>
                  <FormField label="Tagline">
                    <input
                      value={form.tagline}
                      onChange={(event) => set('tagline', event.target.value)}
                      className={adminInput}
                    />
                  </FormField>
                  <FormField label="Support email">
                    <input
                      type="email"
                      value={form.supportEmail}
                      onChange={(event) => set('supportEmail', event.target.value)}
                      className={adminInput}
                    />
                  </FormField>
                  <FormField label="Support phone">
                    <input
                      value={form.supportPhone}
                      onChange={(event) => set('supportPhone', event.target.value)}
                      className={adminInput}
                    />
                  </FormField>
                  <FormField label="Store Domain URL" hint="Used for email links (e.g. https://yourstore.com)">
                    <input
                      type="url"
                      value={form.baseUrl}
                      onChange={(event) => set('baseUrl', event.target.value)}
                      placeholder="https://example.com"
                      className={adminInput}
                    />
                  </FormField>
                </div>
                <div className="mt-3.5">
                  <FormField label="Registered address">
                    <textarea
                      value={form.address}
                      onChange={(event) => set('address', event.target.value)}
                      rows={2}
                      className={cn(adminInput, 'min-h-16 resize-y py-2.5 leading-relaxed')}
                    />
                  </FormField>
                </div>
              </AdminCard>

              <AdminCard title="Regional" subtitle="Formatting for prices, dates and weights.">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <FormField label="Currency" hint="Used by formatCurrency across the app.">
                    <select
                      value={form.currency}
                      onChange={(event) => set('currency', event.target.value)}
                      className={adminInput}
                    >
                      {['USD', 'IDR', 'SGD', 'EUR', 'GBP', 'AUD', 'MAD'].map((code) => (
                        <option key={code} value={code}>
                          {code === 'MAD' ? 'MAD (Morocco Dirham)' : code}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Locale">
                    <select
                      value={form.locale}
                      onChange={(event) => set('locale', event.target.value)}
                      className={adminInput}
                    >
                      {['en-US', 'en-GB', 'id-ID', 'ms-MY'].map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Timezone">
                    <select
                      value={form.timezone}
                      onChange={(event) => set('timezone', event.target.value)}
                      className={adminInput}
                    >
                      {['Asia/Jakarta', 'Asia/Singapore', 'UTC', 'Europe/London', 'America/New_York'].map(
                        (zone) => (
                          <option key={zone} value={zone}>
                            {zone}
                          </option>
                        )
                      )}
                    </select>
                  </FormField>
                  <FormField label="Weight unit">
                    <select
                      value={form.weightUnit}
                      onChange={(event) => set('weightUnit', event.target.value)}
                      className={adminInput}
                    >
                      {['kg', 'g', 'lb', 'oz'].map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>
              </AdminCard>

              <AdminCard
                title="Store Logo"
                subtitle="Upload an image file or paste a URL. Automatically used across the storefront header, footer, browser tab icon (favicon), and social share cards."
              >
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    {/* Preview */}
                    <div className="shrink-0 w-28 h-28 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden relative group">
                      {form.logoUrl ? (
                        <>
                          <img
                            src={form.logoUrl}
                            alt="Logo preview"
                            className="w-full h-full object-contain p-2"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                          <button
                            type="button"
                            onClick={() => set('logoUrl', '')}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-white/90 text-slate-500 hover:text-rose-600 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Remove logo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <div className="text-center p-2">
                          <Image className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                          <span className="text-[10px] font-bold text-slate-400">No logo</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-3">
                      {/* Upload Box */}
                      <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file) void handleLogoUpload(file);
                        }}
                        className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-3.5 flex flex-wrap items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-purple-600 shadow-xs border border-slate-100">
                            {logoUploading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                          </span>
                          <div>
                            <p className="text-[12px] font-bold text-slate-800">
                              {logoUploading ? 'Uploading logo…' : 'Upload logo file'}
                            </p>
                            <p className="text-[10.5px] text-slate-400 font-medium">
                              PNG, SVG, WebP or JPG up to 15 MB
                            </p>
                          </div>
                        </div>

                        <div>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-[11.5px] font-bold text-white transition-colors hover:bg-slate-800 active:scale-95">
                            <Upload className="h-3 w-3" />
                            <span>Choose file</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                              className="hidden"
                              disabled={logoUploading}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleLogoUpload(file);
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {logoError && (
                        <p className="text-[11.5px] font-bold text-rose-600">
                          {logoError}
                        </p>
                      )}

                      {/* URL input fallback */}
                      <FormField label="Or paste logo URL" hint="Direct link to hosted logo image">
                        <input
                          type="url"
                          value={form.logoUrl}
                          onChange={(e) => set('logoUrl', e.target.value)}
                          placeholder="https://yourstore.com/logo.png"
                          className={adminInput}
                        />
                      </FormField>

                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => set('logoUrl', '')}
                          className="text-[11.5px] font-bold text-rose-500 hover:text-rose-700 transition-colors inline-block"
                        >
                          Remove logo
                        </button>
                      )}
                    </div>
                  </div>
                  {!form.logoUrl && (
                    <p className="text-[11.5px] font-medium text-slate-400">
                      When no logo is set, the storefront displays the shopping bag icon and store name.
                    </p>
                  )}
                </div>
              </AdminCard>

              <AdminCard
                title="SEO & Browser Tab Metadata"
                subtitle="Specify how your store appears in browser tabs, Google search results, and social media share cards."
                actions={
                  <button
                    type="button"
                    onClick={() => {
                      setSeoAiError(null);
                      setSeoAiModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-xs shadow-purple-500/20 active:scale-95 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI SEO Generator</span>
                  </button>
                }
              >
                <div className="space-y-4">
                  {/* Live Previews */}
                  <div className="grid gap-3 lg:grid-cols-2">
                    {/* Browser Tab Live Preview */}
                    <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <Globe className="w-3 h-3 text-purple-600" />
                          Browser Tab Preview
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">Live Preview</span>
                      </div>
                      <div className="flex items-center gap-2 bg-white rounded-t-lg border-t border-x border-slate-200 px-3 py-2 max-w-[280px] shadow-2xs">
                        {form.logoUrl ? (
                          <img
                            src={form.logoUrl}
                            alt="Favicon"
                            className="w-4 h-4 object-contain rounded-xs shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                        ) : (
                          <Store className="w-4 h-4 text-purple-600 shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-slate-700 truncate">
                          {form.seoTitle?.trim() || `${form.storeName || 'VegasTech'} - ${form.tagline || 'Everything you need'}`}
                        </span>
                      </div>
                      <div className="h-1 bg-white rounded-b-lg border border-slate-200" />
                    </div>

                    {/* Google Search Snippet Preview */}
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                            {form.logoUrl ? (
                              <img src={form.logoUrl} alt="" className="w-full h-full object-contain" />
                            ) : (
                              <Globe className="w-2.5 h-2.5 text-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-slate-700 truncate">{form.storeName || 'VegasTech'}</p>
                            <p className="text-[10px] text-slate-400 truncate">{form.baseUrl || 'https://vegas-tech.com'}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">Google Snippet</span>
                      </div>
                      <h4 className="text-sm font-semibold text-blue-700 hover:underline truncate pt-0.5">
                        {form.seoTitle?.trim() || `${form.storeName || 'VegasTech'} - ${form.tagline || 'Everything you need'}`}
                      </h4>
                      <p className="text-[11.5px] text-slate-600 line-clamp-2 leading-relaxed">
                        {form.seoDescription?.trim() || `VegasTech shipping from ${form.storeName || 'VegasTech'}.`}
                      </p>
                    </div>
                  </div>

                  {/* Form Inputs */}
                  <div className="space-y-3">
                    <FormField
                      label="Browser Tab & Page Title (SEO Title)"
                      hint={`${(form.seoTitle || '').length}/60 recommended chars. Fallback: "${form.storeName} - ${form.tagline}"`}
                    >
                      <input
                        type="text"
                        value={form.seoTitle}
                        onChange={(e) => set('seoTitle', e.target.value)}
                        placeholder={`${form.storeName || 'VegasTech'} - ${form.tagline || 'Fast shipping'}`}
                        className={adminInput}
                      />
                    </FormField>

                    <FormField
                      label="Meta Description (Search & Social Sharing)"
                      hint={`${(form.seoDescription || '').length}/160 recommended chars. Fallback: "VegasTech shipping from ${form.storeName}."`}
                    >
                      <textarea
                        rows={3}
                        value={form.seoDescription}
                        onChange={(e) => set('seoDescription', e.target.value)}
                        placeholder={`VegasTech shipping from ${form.storeName || 'VegasTech'}.`}
                        className={cn(adminInput, 'min-h-[75px] resize-y py-2.5 leading-relaxed')}
                      />
                    </FormField>
                  </div>
                </div>
              </AdminCard>

              <AdminCard
                title="Social Media Links"
                subtitle="These appear in the footer. Add, edit or remove any platform."
                actions={
                  <button
                    type="button"
                    onClick={() =>
                      set('socialLinks', [
                        ...(form.socialLinks || []),
                        { platform: 'Instagram', url: '' },
                      ])
                    }
                    className={adminButton.ghost}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add link
                  </button>
                }
              >
                {(!form.socialLinks || form.socialLinks.length === 0) ? (
                  <div className="flex flex-col items-center gap-3 py-8 text-slate-400">
                    <div className="flex items-center gap-3">
                      <Facebook className="w-5 h-5 text-slate-300" />
                      <Instagram className="w-5 h-5 text-slate-300" />
                      <Twitter className="w-5 h-5 text-slate-300" />
                      <Youtube className="w-5 h-5 text-slate-300" />
                    </div>
                    <p className="text-[12.5px] font-semibold text-slate-400">No social links yet. Click &quot;Add link&quot; to get started.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {form.socialLinks.map((link, idx) => {
                      const PLATFORMS = ['Facebook', 'Twitter', 'X', 'Instagram', 'YouTube', 'TikTok', 'LinkedIn', 'Pinterest', 'Snapchat'];
                      const PlatformIcon: Record<string, React.ComponentType<{ className?: string }>> = {
                        Facebook, Twitter, X: Twitter, Instagram, YouTube: Youtube, TikTok: Music2, LinkedIn: Linkedin, Pinterest: Pin, Snapchat: Ghost,
                      };
                      const Icon = PlatformIcon[link.platform] || Globe;
                      return (
                        <div key={idx} className="flex items-center gap-3">
                          <div className="shrink-0 w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
                            <Icon className="w-4 h-4 text-slate-500" />
                          </div>
                          <select
                            value={link.platform}
                            onChange={(e) => {
                              const updated = [...form.socialLinks];
                              updated[idx] = { ...updated[idx], platform: e.target.value };
                              set('socialLinks', updated);
                            }}
                            className={cn(adminInput, 'w-36 shrink-0')}
                          >
                            {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                          </select>
                          <input
                            type="url"
                            value={link.url}
                            onChange={(e) => {
                              const updated = [...form.socialLinks];
                              updated[idx] = { ...updated[idx], url: e.target.value };
                              set('socialLinks', updated);
                            }}
                            placeholder={`https://${link.platform.toLowerCase()}.com/yourpage`}
                            className={cn(adminInput, 'flex-1 min-w-0')}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = form.socialLinks.filter((_, i) => i !== idx);
                              set('socialLinks', updated);
                            }}
                            className="shrink-0 p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </AdminCard>

              <AdminCard title="Availability">
                <div className="space-y-4">
                  <Toggle
                    checked={form.maintenance}
                    onChange={(next) => set('maintenance', next)}
                    label="Maintenance mode"
                    description="Shows a holding page to shoppers while the admin panel stays reachable."
                  />
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'sections' && (
            <>
              <AdminCard
                title="Homepage Sections Visibility"
                subtitle="Activate or deactivate any section on the storefront homepage in real-time."
                actions={
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        set('showHeroBanner', true);
                        set('showTrustBadges', true);
                        set('showCategories', true);
                        set('showPromoCards', true);
                        set('showBestDeals', true);
                        set('showRecommended', true);
                        set('showAppDownload', true);
                        set('showTestimonials', true);
                        set('showNewsletter', true);
                      }}
                      className={adminButton.ghost}
                    >
                      Enable All
                    </button>
                  </div>
                }
              >
                <p className="text-[12.5px] font-medium leading-relaxed text-slate-600 mb-6">
                  Manage the layout structure of your storefront. When a section is disabled, it will be instantly hidden from both desktop and mobile users without deleting any underlying products or content.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Hero Banner */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-xs">
                          1
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Hero Carousel Banner</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Main top slider with headline offers & CTAs</p>
                        </div>
                      </div>
                      <Link
                        href="/admin/settings/hero"
                        className="text-[11px] font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        Edit Slides →
                      </Link>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showHeroBanner}
                        onChange={(next) => set('showHeroBanner', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Trust Badges */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xs">
                          2
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Trust & Guarantee Badges</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Free delivery, 30-day returns, warranty, support</p>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showTrustBadges}
                        onChange={(next) => set('showTrustBadges', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Category Grid */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                          3
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Category Circles Grid</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Quick category navigation circles with icons</p>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showCategories}
                        onChange={(next) => set('showCategories', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Promo Cards */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs">
                          4
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">3-Card Promo Offers</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Flash sale timer, shipping badge & new arrivals</p>
                        </div>
                      </div>
                      <Link
                        href="/admin/settings/promos"
                        className="text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        Edit Cards →
                      </Link>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showPromoCards}
                        onChange={(next) => set('showPromoCards', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Best Deals */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xs">
                          5
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Best Deals & Top Deals Cards</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Curated discounted products and daily deal banners</p>
                        </div>
                      </div>
                      <Link
                        href="/admin/settings/top-deals"
                        className="text-[11px] font-bold text-amber-600 hover:text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg transition-colors"
                      >
                        Top Deals Cards →
                      </Link>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showBestDeals}
                        onChange={(next) => set('showBestDeals', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Recommended Products */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs">
                          6
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Recommended For You</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Personalized product recommendation feed</p>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showRecommended}
                        onChange={(next) => set('showRecommended', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Mobile App Download */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center font-bold text-xs">
                          7
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">App Download Banner</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Mobile app promo card with QR code & store buttons</p>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showAppDownload}
                        onChange={(next) => set('showAppDownload', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Testimonials */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-yellow-100 text-yellow-600 flex items-center justify-center font-bold text-xs">
                          8
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Testimonials & Reviews</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Customer social proof and rating highlights</p>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showTestimonials}
                        onChange={(next) => set('showTestimonials', next)}
                        label=""
                      />
                    </div>
                  </div>

                  {/* Newsletter Subscription */}
                  <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3 md:col-span-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center font-bold text-xs">
                          9
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">Newsletter Subscription Banner</h4>
                          <p className="text-[11px] text-slate-400 font-medium">Email subscription banner with member discount prompt</p>
                        </div>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Visible on Storefront</span>
                      <Toggle
                        checked={form.showNewsletter}
                        onChange={(next) => set('showNewsletter', next)}
                        label=""
                      />
                    </div>
                  </div>
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'languages' && (
            <AdminCard
              title="Storefront Languages"
              subtitle="Add and manage languages for your customers."
              actions={
                <Link href="/admin/settings/languages" className={adminButton.secondary}>
                  <Globe className="h-4 w-4" />
                  Manage Languages
                </Link>
              }
            >
              <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">
                Configure which languages are available on the storefront and manage AI-powered
                translations for products and categories.
              </p>
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-slate-200 px-3.5 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Globe className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-black text-slate-900">
                    AI Translation ready
                  </span>
                  <span className="block text-[11.5px] font-medium text-slate-400">
                    Enable Puter.com AI (Free · Zero Config) or connect an API key in Integrations.
                  </span>
                </span>
                <Link href="/admin/integrations" className={adminButton.ghost}>
                  Configure AI
                </Link>
              </div>
            </AdminCard>
          )}

          {tab === 'store' && (
            <>
              <AdminCard title="Checkout" subtitle="How shoppers get through the bag.">
                <div className="space-y-4">
                  <Toggle
                    checked={form.guestCheckout}
                    onChange={(next) => set('guestCheckout', next)}
                    label="Allow guest checkout"
                    description="Without this, shoppers must create an account before paying."
                  />
                  <Toggle
                    checked={form.reviewsRequireApproval}
                    onChange={(next) => set('reviewsRequireApproval', next)}
                    label="Reviews need approval"
                    description="New reviews land in the moderation queue instead of publishing straight away."
                  />
                </div>
              </AdminCard>

              <AdminCard title="Inventory" subtitle="Thresholds the Inventory page reads.">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <FormField label="Low-stock threshold" hint="Units at or below this are flagged.">
                    <input
                      value={form.stockThreshold}
                      onChange={(event) =>
                        set('stockThreshold', event.target.value.replace(/[^0-9]/g, ''))
                      }
                      inputMode="numeric"
                      className={adminInput}
                    />
                  </FormField>
                  <FormField label="When out of stock">
                    <select
                      value={form.outOfStockBehaviour}
                      onChange={(event) => set('outOfStockBehaviour', event.target.value)}
                      className={adminInput}
                    >
                      <option value="hide-buy-button">Show product, disable Add to Bag</option>
                      <option value="allow-backorder">Allow backorders</option>
                      <option value="hide-product">Hide the product entirely</option>
                    </select>
                  </FormField>
                </div>
              </AdminCard>

              <AdminCard
                title="Storefront pages"
                subtitle="Content and indexing live on their own screen."
                actions={
                  <Link href="/admin/content/pages" className={adminButton.secondary}>
                    Manage pages
                  </Link>
                }
              >
                <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">
                  Page copy comes from <span className="font-mono text-[11.5px]">lib/content.ts</span>{' '}
                  and the route list from{' '}
                  <span className="font-mono text-[11.5px]">lib/site-pages.ts</span>, which also
                  generates <span className="font-mono text-[11.5px]">/robots.txt</span> and{' '}
                  <span className="font-mono text-[11.5px]">/sitemap.xml</span>.
                </p>
              </AdminCard>
            </>
          )}

          {tab === 'social' && (
            <>
              <AdminCard title="Google Authentication" subtitle="Enable sign-in and registration with Google.">
                {socialLoading ? (
                  <div className="flex h-32 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Toggle
                      label="Enable Google Login"
                      description="Allow customers to sign in with their Google accounts."
                      checked={social.googleEnabled}
                      onChange={(val) => { setSocial({ ...social, googleEnabled: val }); setSocialDirty(true); }}
                    />
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <FormField label="Client ID">
                        <input
                          value={social.googleClientId}
                          onChange={(e) => { setSocial({ ...social, googleClientId: e.target.value }); setSocialDirty(true); }}
                          className={adminInput}
                          placeholder="e.g. 123456789-abc.apps.googleusercontent.com"
                        />
                      </FormField>
                      <FormField label="Client Secret">
                        <input
                          type="password"
                          value={social.googleClientSecret}
                          onChange={(e) => { setSocial({ ...social, googleClientSecret: e.target.value }); setSocialDirty(true); }}
                          className={adminInput}
                        />
                      </FormField>
                    </div>
                  </div>
                )}
              </AdminCard>

              <AdminCard title="Apple Authentication" subtitle="Enable sign-in and registration with Apple ID.">
                {socialLoading ? (
                  <div className="flex h-32 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Toggle
                      label="Enable Apple Login"
                      description="Allow customers to sign in with their Apple ID."
                      checked={social.appleEnabled}
                      onChange={(val) => { setSocial({ ...social, appleEnabled: val }); setSocialDirty(true); }}
                    />
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <FormField label="Service ID (Client ID)">
                        <input
                          value={social.appleClientId}
                          onChange={(e) => { setSocial({ ...social, appleClientId: e.target.value }); setSocialDirty(true); }}
                          className={adminInput}
                          placeholder="e.g. com.yourstore.login"
                        />
                      </FormField>
                      <FormField label="Team ID">
                        <input
                          value={social.appleTeamId}
                          onChange={(e) => { setSocial({ ...social, appleTeamId: e.target.value }); setSocialDirty(true); }}
                          className={adminInput}
                          placeholder="e.g. ABCD1234EF"
                        />
                      </FormField>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <FormField label="Key ID">
                        <input
                          value={social.appleKeyId}
                          onChange={(e) => { setSocial({ ...social, appleKeyId: e.target.value }); setSocialDirty(true); }}
                          className={adminInput}
                          placeholder="e.g. 12345ABCDE"
                        />
                      </FormField>
                      <FormField label="Private Key (.p8)">
                        <textarea
                          value={social.applePrivateKey}
                          onChange={(e) => { setSocial({ ...social, applePrivateKey: e.target.value }); setSocialDirty(true); }}
                          className={cn(adminInput, "h-24 py-2 font-mono text-[11px]")}
                          placeholder="-----BEGIN PRIVATE KEY----- ..."
                        />
                      </FormField>
                    </div>
                  </div>
                )}
              </AdminCard>
            </>
          )}

          {tab === 'shipping' && (
            <>
              <AdminCard title="Rates" subtitle="What the storefront quotes at checkout.">
                <div className="grid gap-3.5 sm:grid-cols-3">
                  <FormField label="Free shipping over" hint="Leave 0 to always charge.">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                        {getCurrencySymbol()}
                      </span>
                      <input
                        value={form.freeShippingThreshold}
                        onChange={(event) =>
                          set('freeShippingThreshold', event.target.value.replace(/[^0-9.]/g, ''))
                        }
                        inputMode="decimal"
                        className={cn(adminInput, 'pl-8')}
                      />
                    </div>
                  </FormField>
                  <FormField label="Standard rate">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                        {getCurrencySymbol()}
                      </span>
                      <input
                        value={form.standardRate}
                        onChange={(event) =>
                          set('standardRate', event.target.value.replace(/[^0-9.]/g, ''))
                        }
                        inputMode="decimal"
                        className={cn(adminInput, 'pl-8')}
                      />
                    </div>
                  </FormField>
                  <FormField label="Express rate">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                        {getCurrencySymbol()}
                      </span>
                      <input
                        value={form.expressRate}
                        onChange={(event) =>
                          set('expressRate', event.target.value.replace(/[^0-9.]/g, ''))
                        }
                        inputMode="decimal"
                        className={cn(adminInput, 'pl-8')}
                      />
                    </div>
                  </FormField>
                </div>
                <div className="mt-4 space-y-4">
                  <Toggle
                    checked={form.localPickup}
                    onChange={(next) => set('localPickup', next)}
                    label="Offer local pickup"
                    description="Shoppers can collect from any branch listed on /stores."
                  />
                  <Toggle
                    checked={form.internationalShipping}
                    onChange={(next) => set('internationalShipping', next)}
                    label="Ship internationally"
                    description="Turning this off limits checkout to Zone 1."
                  />
                </div>
              </AdminCard>

              <AdminCard
                title="Checkout Countries & City Delivery Rates"
                subtitle="Specify active checkout countries and customize the exact delivery fee for every city."
                actions={
                  <button
                    type="button"
                    onClick={() => {
                      const current = form.checkoutCountries || [];
                      const next = COUNTRIES_ISO_LIST.find(
                        (c) => !current.includes(c.name)
                      );
                      if (next) {
                        set('checkoutCountries', [...current, next.name]);
                        setExpandedCountries(prev => ({ ...prev, [next.name]: true }));
                      }
                    }}
                    className={adminButton.ghost}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add country
                  </button>
                }
              >
                <div className="space-y-6">
                  {(form.checkoutCountries || []).length === 0 && (
                    <p className="text-[12.5px] font-semibold text-slate-400 py-4 text-center">
                      No countries set — all countries will be shown.
                    </p>
                  )}
                  {(form.checkoutCountries || []).map((countryName, idx) => {
                    const item = COUNTRIES_ISO_LIST.find((c) => c.name === countryName);
                    const isExpanded = expandedCountries[countryName] !== false;
                    const presetList = PRESET_CITIES_BY_COUNTRY[countryName] || [];

                    const allRates = form.cityDeliveryRates || {};
                    const customCitiesForCountry = Object.keys(allRates).filter(k => {
                      if (k.startsWith(`${countryName}:`)) return true;
                      return !presetList.includes(k) && !Object.values(PRESET_CITIES_BY_COUNTRY).some(arr => arr.includes(k) && arr !== presetList);
                    }).map(k => k.startsWith(`${countryName}:`) ? k.replace(`${countryName}:`, '') : k);

                    const combinedCities = Array.from(new Set([...presetList, ...customCitiesForCountry]));
                    const searchTerm = (citySearchByCountry[countryName] || '').toLowerCase().trim();
                    const filteredCities = combinedCities.filter(c => c.toLowerCase().includes(searchTerm));

                    const configuredCount = combinedCities.filter(c => {
                      const rate = allRates[c] ?? allRates[`${countryName}:${c}`];
                      return rate !== undefined && rate !== null;
                    }).length;

                    return (
                      <div key={idx} className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5 space-y-4">
                        {/* Country Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                            <span className="text-2xl shrink-0 w-9 text-center">
                              {item?.flag || '🌍'}
                            </span>
                            <select
                              value={countryName}
                              onChange={(e) => {
                                const newCountry = e.target.value;
                                const updated = [...(form.checkoutCountries || [])];
                                updated[idx] = newCountry;
                                set('checkoutCountries', updated);
                                setExpandedCountries(prev => ({ ...prev, [newCountry]: true }));
                              }}
                              className={cn(adminInput, 'flex-1 font-bold text-slate-800')}
                            >
                              {COUNTRIES_ISO_LIST.map((c) => (
                                <option key={c.code} value={c.name}>
                                  {c.flag} {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedCountries(prev => ({
                                  ...prev,
                                  [countryName]: !isExpanded
                                }));
                              }}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-colors shadow-2xs"
                            >
                              <MapPin className="w-3.5 h-3.5 text-purple-600" />
                              <span>Cities & Delivery Rates ({configuredCount}/{combinedCities.length})</span>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const updated = (form.checkoutCountries || []).filter((_, i) => i !== idx);
                                set('checkoutCountries', updated);
                              }}
                              className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                              title="Remove country"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Collapsible Cities and Delivery Rates Area */}
                        {isExpanded && (
                          <div className="pt-3 border-t border-slate-200/70 space-y-3.5 animate-in fade-in duration-150">
                            {/* Filter and Bulk Setting Toolbar */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white p-3 rounded-xl border border-slate-200/60 shadow-2xs">
                              {/* Search */}
                              <div className="relative flex-1">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  type="text"
                                  value={citySearchByCountry[countryName] || ''}
                                  onChange={(e) => setCitySearchByCountry(prev => ({ ...prev, [countryName]: e.target.value }))}
                                  placeholder={`Search ${combinedCities.length} cities in ${countryName}...`}
                                  className={cn(adminInput, 'pl-8 py-1.5 text-xs')}
                                />
                              </div>

                              {/* Bulk Set All Cities */}
                              <div className="flex items-center gap-1.5">
                                <div className="relative w-24">
                                  <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                                    {getCurrencySymbol()}
                                  </span>
                                  <input
                                    type="text"
                                    value={bulkRateByCountry[countryName] || ''}
                                    onChange={(e) => {
                                      const val = e.target.value.replace(/[^0-9.]/g, '');
                                      setBulkRateByCountry(prev => ({ ...prev, [countryName]: val }));
                                    }}
                                    placeholder="Rate"
                                    className={cn(adminInput, 'pl-6 py-1.5 text-xs')}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const rateVal = parseFloat(bulkRateByCountry[countryName] || '0') || 0;
                                    const updated = { ...form.cityDeliveryRates };
                                    for (const city of combinedCities) {
                                      updated[city] = rateVal;
                                    }
                                    set('cityDeliveryRates', updated);
                                  }}
                                  className="px-2.5 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-xl text-xs font-bold transition-colors whitespace-nowrap"
                                >
                                  Set all cities
                                </button>
                              </div>

                              {/* Add Custom City */}
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={customCityByCountry[countryName] || ''}
                                  onChange={(e) => setCustomCityByCountry(prev => ({ ...prev, [countryName]: e.target.value }))}
                                  placeholder="Add city..."
                                  className={cn(adminInput, 'py-1.5 text-xs w-28 sm:w-32')}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const newCity = (customCityByCountry[countryName] || '').trim();
                                      if (newCity && !combinedCities.includes(newCity)) {
                                        const defaultRate = form.standardRate ? Number(form.standardRate) : 0;
                                        set('cityDeliveryRates', { ...form.cityDeliveryRates, [newCity]: defaultRate });
                                        setCustomCityByCountry(prev => ({ ...prev, [countryName]: '' }));
                                      }
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newCity = (customCityByCountry[countryName] || '').trim();
                                    if (newCity && !combinedCities.includes(newCity)) {
                                      const defaultRate = form.standardRate ? Number(form.standardRate) : 0;
                                      set('cityDeliveryRates', { ...form.cityDeliveryRates, [newCity]: defaultRate });
                                      setCustomCityByCountry(prev => ({ ...prev, [countryName]: '' }));
                                    }
                                  }}
                                  className="px-2.5 py-1.5 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* City Rates Grid */}
                            <div className="max-h-[380px] overflow-y-auto pr-1 space-y-1 rounded-xl">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {filteredCities.map((city) => {
                                  const currentRate = allRates[city] ?? allRates[`${countryName}:${city}`];
                                  const isCustom = !presetList.includes(city);

                                  return (
                                    <div
                                      key={city}
                                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200/80 bg-white hover:border-purple-200 hover:shadow-2xs transition-all"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                          <p className="text-xs font-bold text-slate-800 truncate" title={city}>
                                            {city}
                                          </p>
                                          {isCustom && (
                                            <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-50 text-purple-600">
                                              Custom
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[10px] text-slate-400">
                                          {currentRate === 0
                                            ? 'Free delivery'
                                            : currentRate != null
                                            ? `${getCurrencySymbol()} ${currentRate}`
                                            : `Standard (${getCurrencySymbol()} ${form.standardRate || 0})`}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <div className="relative w-20">
                                          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                                            {getCurrencySymbol()}
                                          </span>
                                          <input
                                            type="text"
                                            value={currentRate !== undefined && currentRate !== null ? currentRate : ''}
                                            onChange={(e) => {
                                              const raw = e.target.value.replace(/[^0-9.]/g, '');
                                              const updated = { ...form.cityDeliveryRates };
                                              if (raw === '') {
                                                delete updated[city];
                                                delete updated[`${countryName}:${city}`];
                                              } else {
                                                updated[city] = parseFloat(raw) || 0;
                                              }
                                              set('cityDeliveryRates', updated);
                                            }}
                                            placeholder={String(form.standardRate || '0')}
                                            className={cn(adminInput, 'pl-6 py-1 text-xs text-right font-bold')}
                                          />
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => {
                                            const updated = { ...form.cityDeliveryRates };
                                            updated[city] = 0;
                                            set('cityDeliveryRates', updated);
                                          }}
                                          className={cn(
                                            'px-1.5 py-1 text-[10px] font-extrabold rounded-lg transition-colors',
                                            currentRate === 0
                                              ? 'bg-emerald-100 text-emerald-700'
                                              : 'bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'
                                          )}
                                          title="Set as Free Delivery"
                                        >
                                          FREE
                                        </button>

                                        {isCustom && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updated = { ...form.cityDeliveryRates };
                                              delete updated[city];
                                              delete updated[`${countryName}:${city}`];
                                              set('cityDeliveryRates', updated);
                                            }}
                                            className="p-1 text-slate-300 hover:text-rose-500 rounded-lg"
                                            title="Delete custom city"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              {filteredCities.length === 0 && (
                                <p className="text-center py-6 text-xs text-slate-400 font-medium">
                                  No cities found matching &quot;{citySearchByCountry[countryName]}&quot;.
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {(form.checkoutCountries || []).length === 1 && (
                    <p className="text-[11.5px] font-medium text-slate-400">
                      Single country mode — this country will be auto-selected at checkout.
                    </p>
                  )}
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'payments' && (
            <>
              <AdminCard title="Accepted methods" subtitle="Choose and configure payment gateways and methods for checkout.">
                <div className="space-y-4">

                  {/* 1. Credit & Debit Cards */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-sm transition-all">
                    <Toggle
                      checked={form.cards}
                      onChange={(next) => set('cards', next)}
                      label="Credit and debit cards"
                      description="Accept Visa, Mastercard, American Express, and JCB via card gateway."
                    />
                    {form.cards && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Card Gateway Linking</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-500">Environment:</span>
                            <select
                              value={form.cardGatewayMode}
                              onChange={(e) => set('cardGatewayMode', e.target.value as any)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 outline-none"
                            >
                              <option value="test">Sandbox / Test</option>
                              <option value="live">Live / Production</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <FormField label="Publishable / Public API Key" hint="Starts with pk_test_ or pk_live_">
                            <input
                              value={form.stripePublishableKey}
                              onChange={(e) => set('stripePublishableKey', e.target.value)}
                              placeholder="pk_test_..."
                              className={adminInput}
                            />
                          </FormField>
                          <FormField label="Secret API Key" hint="Stored securely for server-side charge verification">
                            <input
                              type="password"
                              value={form.stripeSecretKey}
                              onChange={(e) => set('stripeSecretKey', e.target.value)}
                              placeholder="sk_test_..."
                              className={adminInput}
                            />
                          </FormField>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. Digital Wallets */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-sm transition-all">
                    <Toggle
                      checked={form.wallets}
                      onChange={(next) => set('wallets', next)}
                      label="Digital wallets"
                      description="One-touch payments via Apple Pay and Google Pay."
                    />
                    {form.wallets && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Digital Wallet Configuration</span>
                        <FormField label="Apple Pay / Google Pay Merchant Identifier" hint="Registered merchant ID from Apple Developer / Google Pay console">
                          <input
                            value={form.walletMerchantId}
                            onChange={(e) => set('walletMerchantId', e.target.value)}
                            placeholder="merchant.com.novashop"
                            className={adminInput}
                          />
                        </FormField>
                      </div>
                    )}
                  </div>

                  {/* 3. Bank Transfer */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-sm transition-all">
                    <Toggle
                      checked={form.bankTransfer}
                      onChange={(next) => set('bankTransfer', next)}
                      label="Bank transfer (Wire / Virement)"
                      description="Direct bank wire transfer with manual or automated confirmation."
                    />
                    {form.bankTransfer && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Bank Account Details (Shown to Customer)</span>
                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <FormField label="Bank Name" hint="e.g. Attijariwafa Bank, BMCE, CIH, Chase">
                            <input
                              value={form.bankName}
                              onChange={(e) => set('bankName', e.target.value)}
                              placeholder="Attijariwafa Bank"
                              className={adminInput}
                            />
                          </FormField>
                          <FormField label="Account Holder Name" hint="Company or individual name">
                            <input
                              value={form.bankAccountName}
                              onChange={(e) => set('bankAccountName', e.target.value)}
                              placeholder="VegasTech SARL"
                              className={adminInput}
                            />
                          </FormField>
                          <FormField label="Account Number / RIB / IBAN" hint="24-digit RIB or International IBAN">
                            <input
                              value={form.bankAccountNumber}
                              onChange={(e) => set('bankAccountNumber', e.target.value)}
                              placeholder="007 780 0001234567890123 45"
                              className={adminInput}
                            />
                          </FormField>
                          <FormField label="SWIFT / BIC Code (Optional)" hint="For international transfers">
                            <input
                              value={form.bankSwiftCode}
                              onChange={(e) => set('bankSwiftCode', e.target.value)}
                              placeholder="BCMAMAMC"
                              className={adminInput}
                            />
                          </FormField>
                        </div>
                        <FormField label="Payment Instructions / Note" hint="Instructions displayed during checkout and in order confirmation">
                          <textarea
                            value={form.bankInstructions}
                            onChange={(e) => set('bankInstructions', e.target.value)}
                            rows={2}
                            placeholder="Please transfer the total amount to the account above and include your Order Number in the reference."
                            className={cn(adminInput, 'resize-none py-2.5')}
                          />
                        </FormField>
                      </div>
                    )}
                  </div>

                  {/* 4. PayPal */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-sm transition-all">
                    <Toggle
                      checked={form.paypal}
                      onChange={(next) => set('paypal', next)}
                      label="PayPal"
                      description="Accept PayPal balance, linked cards, and Pay in 4."
                    />
                    {form.paypal && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-purple-600">PayPal API Credentials</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-500">Environment:</span>
                            <select
                              value={form.paypalMode}
                              onChange={(e) => set('paypalMode', e.target.value as any)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 outline-none"
                            >
                              <option value="sandbox">Sandbox (Testing)</option>
                              <option value="live">Live (Production)</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <FormField label="PayPal Client ID" hint="From PayPal Developer Dashboard">
                            <input
                              value={form.paypalClientId}
                              onChange={(e) => set('paypalClientId', e.target.value)}
                              placeholder="AZDxjD5G..."
                              className={adminInput}
                            />
                          </FormField>
                          <FormField label="PayPal Client Secret" hint="Keep private and never share publicly">
                            <input
                              type="password"
                              value={form.paypalSecret}
                              onChange={(e) => set('paypalSecret', e.target.value)}
                              placeholder="EL_..."
                              className={adminInput}
                            />
                          </FormField>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 5. Cash on Delivery */}
                  <div className="rounded-2xl border border-slate-100 bg-white p-4.5 shadow-sm transition-all">
                    <Toggle
                      checked={form.cashOnDelivery}
                      onChange={(next) => set('cashOnDelivery', next)}
                      label="Cash on delivery (COD)"
                      description="Customers pay in cash when receiving their package."
                    />
                    {form.cashOnDelivery && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200">
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-600">Cash On Delivery Rules</span>
                        <div className="grid gap-3.5 sm:grid-cols-2">
                          <FormField label="Additional COD Fee" hint="Optional fee added when paying cash (0 for free)">
                            <input
                              value={form.codFee}
                              onChange={(e) => set('codFee', e.target.value.replace(/[^0-9.]/g, ''))}
                              placeholder="0"
                              inputMode="decimal"
                              className={adminInput}
                            />
                          </FormField>
                          <FormField label="Maximum Order Limit" hint="Disable COD for orders exceeding this amount">
                            <input
                              value={form.codMaxLimit}
                              onChange={(e) => set('codMaxLimit', e.target.value.replace(/[^0-9.]/g, ''))}
                              placeholder="5000"
                              inputMode="decimal"
                              className={adminInput}
                            />
                          </FormField>
                        </div>
                        <FormField label="Customer Notice / Instructions" hint="Note displayed during checkout step">
                          <input
                            value={form.codInstructions}
                            onChange={(e) => set('codInstructions', e.target.value)}
                            placeholder="Please prepare the exact cash amount for the delivery courier."
                            className={adminInput}
                          />
                        </FormField>
                      </div>
                    )}
                  </div>

                </div>
              </AdminCard>

              <AdminCard title="Capture" subtitle="When the shopper's card is charged.">
                <FormField label="Capture mode">
                  <select
                    value={form.captureMode}
                    onChange={(event) => set('captureMode', event.target.value)}
                    className={adminInput}
                  >
                    <option value="immediate">Charge immediately at checkout</option>
                    <option value="on-fulfilment">Authorise now, charge on fulfilment</option>
                    <option value="manual">Authorise only, capture by hand</option>
                  </select>
                </FormField>
                <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3 text-[11.5px] font-medium leading-relaxed text-slate-500">
                  No payment processor is connected in this demo. The checkout flow validates
                  input and writes an order to session state — it never contacts a gateway,
                  and no card data is collected or stored.
                </p>
              </AdminCard>

              <AdminCard
                title="Processor"
                subtitle="Connect a gateway to take real payments."
                actions={
                  <Link href="/admin/integrations" className={adminButton.secondary}>
                    <Plug className="h-4 w-4" />
                    Integrations
                  </Link>
                }
              >
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 px-3.5 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <Landmark className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-black text-slate-900">
                      No gateway connected
                    </span>
                    <span className="block text-[11.5px] font-medium text-slate-400">
                      Stripe, Midtrans and Xendit are the usual choices for this market.
                    </span>
                  </span>
                  <StatusBadge label="Demo" tone="slate" />
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'taxes' && (
            <AdminCard title="Tax handling" subtitle="Configure how sales tax or VAT is calculated and displayed across your store.">
              <div className="mb-6 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <Toggle
                  checked={form.enableTax}
                  onChange={(next) => set('enableTax', next)}
                  label="Enable tax calculation"
                  description="Calculate and charge tax on orders. When disabled, tax is 0% and no tax line is added to checkout."
                />
              </div>

              {form.enableTax ? (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <FormField label="Tax label" hint="Shown on invoices and the order summary.">
                      <input
                        value={form.taxLabel}
                        onChange={(event) => set('taxLabel', event.target.value)}
                        placeholder="VAT / Tax"
                        className={adminInput}
                      />
                    </FormField>
                    <FormField label="Default rate (%)" hint="Percentage applied to taxable items.">
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">
                          %
                        </span>
                        <input
                          value={form.taxRate}
                          onChange={(event) => set('taxRate', event.target.value.replace(/[^0-9.]/g, ''))}
                          inputMode="decimal"
                          placeholder="0"
                          className={cn(adminInput, 'pl-8')}
                        />
                      </div>
                    </FormField>
                  </div>
                  <div className="space-y-4">
                    <Toggle
                      checked={form.pricesIncludeTax}
                      onChange={(next) => set('pricesIncludeTax', next)}
                      label="Prices include tax"
                      description="Catalog prices are tax-inclusive, and checkout displays tax as included."
                    />
                    <Toggle
                      checked={form.taxByDestination}
                      onChange={(next) => set('taxByDestination', next)}
                      label="Charge by destination"
                      description="Uses the customer's shipping destination rather than the store's default region."
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5 text-center space-y-1 animate-in fade-in duration-200">
                  <p className="text-xs font-black text-slate-800">Tax calculation is currently disabled</p>
                  <p className="text-[11.5px] font-medium text-slate-500">All prices will be charged without additional sales tax or VAT.</p>
                </div>
              )}
            </AdminCard>
          )}

          {tab === 'notifications' && (
            <>
              <AdminCard title="Customer emails" subtitle="Transactional messages shoppers receive.">
                <div className="space-y-4">
                  <Toggle
                    checked={form.emailOrderConfirmation}
                    onChange={(next) => set('emailOrderConfirmation', next)}
                    label="Order confirmation"
                    description="Sent the moment an order is placed."
                  />
                  <Toggle
                    checked={form.emailShipping}
                    onChange={(next) => set('emailShipping', next)}
                    label="Shipping updates"
                    description="Dispatch, out for delivery and delivered."
                  />
                  <Toggle
                    checked={form.emailReviewRequest}
                    onChange={(next) => set('emailReviewRequest', next)}
                    label="Review request"
                    description="Seven days after delivery."
                  />
                  <Toggle
                    checked={form.emailAbandonedBag}
                    onChange={(next) => set('emailAbandonedBag', next)}
                    label="Abandoned bag reminder"
                    description="Managed as an automation under Marketing."
                  />
                </div>
              </AdminCard>

              <AdminCard title="Admin alerts" subtitle="What the team gets pinged about.">
                <div className="space-y-4">
                  <Toggle
                    checked={form.pushNewOrder}
                    onChange={(next) => set('pushNewOrder', next)}
                    label="New order (Browser)"
                    description="A browser notification for every order placed."
                  />
                  <div className="pt-2 pb-4 border-b border-slate-50 space-y-4">
                    <Toggle
                      checked={form.emailNewOrderAdmin}
                      onChange={(next) => set('emailNewOrderAdmin', next)}
                      label="New order (Email)"
                      description="Send an email to selected staff for every new order."
                    />

                    {form.emailNewOrderAdmin && (
                      <div className="ml-10 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                          Email recipients
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {users.map((u) => (
                            <label
                              key={u.email}
                              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={form.newOrderAdminRecipients.includes(u.email)}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...form.newOrderAdminRecipients, u.email]
                                    : form.newOrderAdminRecipients.filter((email) => email !== u.email);
                                  set('newOrderAdminRecipients', next);
                                }}
                                className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                              />
                              <div className="min-w-0">
                                <p className="text-[12px] font-bold text-slate-900 truncate">{u.name}</p>
                                <p className="text-[10px] text-slate-400 truncate">{u.email}</p>
                              </div>
                            </label>
                          ))}
                        </div>
                        {users.length === 0 && !usersLoading && (
                          <p className="text-[11px] text-amber-600 font-medium italic">
                            No admin users found to receive emails.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <Toggle
                    checked={form.pushLowStock}
                    onChange={(next) => set('pushLowStock', next)}
                    label="Low stock"
                    description={`Fires when a product drops to ${form.stockThreshold} units or fewer.`}
                  />
                  <Toggle
                    checked={form.dailyDigest}
                    onChange={(next) => set('dailyDigest', next)}
                    label="Daily digest"
                    description="One summary email at 08:00 in the store timezone."
                  />
                  {form.dailyDigest && (
                    <FormField label="Digest recipient">
                      <input
                        type="email"
                        value={form.digestEmail}
                        onChange={(event) => set('digestEmail', event.target.value)}
                        className={adminInput}
                      />
                    </FormField>
                  )}
                </div>
              </AdminCard>
            </>
          )}

          {tab === 'users' && (
            <>
              <AdminCard
                title="Team"
                subtitle={`${users.length} people with admin access`}
                bodyClassName="p-0"
                actions={
                  isOwner ? (
                    <button
                      type="button"
                      onClick={() => setInviteOpen(true)}
                      className={adminButton.primary}
                    >
                      <Plus className="h-4 w-4" />
                      Invite
                    </button>
                  ) : (
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                      Owner only
                    </span>
                  )
                }
              >
                {usersLoading ? (
                  <div className="flex h-32 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {users.map((user) => (
                      <li key={user.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-[12px] font-black text-purple-700">
                          {user.initials}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-[12.5px] font-black text-slate-900">
                              {user.name}
                            </span>
                            {user.email === currentUser?.email && (
                              <span className="rounded-md bg-purple-100 px-1.5 py-0.5 text-[9.5px] font-black text-purple-700">
                                You
                              </span>
                            )}
                            <StatusBadge label={user.role} tone={ROLE_TONE[user.role as AdminRole] || 'slate'} />
                            {!user.twoFactor && (
                              <span className="text-[10px] font-black uppercase tracking-wider text-amber-600">
                                No 2FA
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[11.5px] font-medium text-slate-400">
                            {user.email} · joined {formatDate(user.joinedAt)}
                          </span>
                        </span>
                        {isOwner && user.email !== currentUser?.email && (
                          <button
                            type="button"
                            onClick={() => handleRemoveUser(user.id)}
                            aria-label={`Remove ${user.name}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="Remove team member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </AdminCard>

              {invitations.length > 0 && (
                <AdminCard
                  title="Pending Invitations"
                  subtitle="People invited but who haven't set up their accounts yet."
                  bodyClassName="p-0"
                >
                  <ul className="divide-y divide-slate-100">
                    {invitations.map((inv) => (
                      <li key={inv.email} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                          <Mail className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-black text-slate-900 truncate">{inv.email}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <StatusBadge label={inv.role} tone={ROLE_TONE[inv.role as AdminRole] || 'slate'} />
                            <span className="text-[11px] font-medium text-slate-400">
                              Expires {formatDate(inv.expires_at)}
                            </span>
                          </div>
                        </span>
                        <div className="flex items-center gap-1">
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => handleResendInvitation(inv.email)}
                              disabled={resendingEmail === inv.email}
                              aria-label="Resend invitation"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-purple-50 hover:text-purple-600 disabled:opacity-50"
                              title="Resend invitation email"
                            >
                              {resendingEmail === inv.email ? (
                                <Loader2 className="h-4 w-4 animate-spin text-purple-600" />
                              ) : (
                                <RotateCw className="h-4 w-4" />
                              )}
                            </button>
                          )}
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => handleDeleteInvitation(inv.email)}
                              aria-label="Delete invitation"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Revoke invitation"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </AdminCard>
              )}

              <AdminCard title="What each role can do">
                <ul className="space-y-2.5">
                  {(Object.keys(roleAbilities) as AdminRole[]).map((role) => (
                    <li key={role} className="flex gap-3 rounded-xl bg-slate-50 px-3.5 py-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600">
                        <UserCog className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <StatusBadge label={role} tone={ROLE_TONE[role]} />
                        <span className="mt-1 block text-[11.5px] font-medium leading-relaxed text-slate-500">
                          {roleAbilities[role]}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </AdminCard>
            </>
          )}

          {tab === 'security' && (
            <>
              <AdminCard title="Sign-in policy">
                <div className="space-y-4">
                  <Toggle
                    checked={form.twoFactorRequired}
                    onChange={(next) => set('twoFactorRequired', next)}
                    label="Require two-factor authentication"
                    description={`${users.filter((user) => !user.twoFactor).length} of ${users.length} admins would need to enrol.`}
                  />
                </div>
                <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
                  <FormField label="Session timeout" hint="Minutes of inactivity before sign-out.">
                    <input
                      value={form.sessionTimeout}
                      onChange={(event) =>
                        set('sessionTimeout', event.target.value.replace(/[^0-9]/g, ''))
                      }
                      inputMode="numeric"
                      className={adminInput}
                    />
                  </FormField>
                  <FormField label="Minimum password length">
                    <input
                      value={form.passwordMinLength}
                      onChange={(event) =>
                        set('passwordMinLength', event.target.value.replace(/[^0-9]/g, ''))
                      }
                      inputMode="numeric"
                      className={adminInput}
                    />
                  </FormField>
                </div>
              </AdminCard>

              <AdminCard title="Admin Security">
                <ul className="space-y-2.5">
                  <SecurityNote
                    icon={ShieldCheck}
                    title="Database-backed authentication"
                    body="Staff accounts are stored in the admin_users table. Passwords are hashed using scrypt."
                  />
                  <SecurityNote
                    icon={Mail}
                    title="Invitation system"
                    body="New staff are invited by email and must set up their own password via a secure, time-limited link."
                  />
                  <SecurityNote
                    icon={KeyRound}
                    title="Session cookies"
                    body="Admin sessions use httpOnly cookies for security, separate from customer sessions."
                  />
                </ul>
              </AdminCard>
            </>
          )}

          {tab === 'email' && (
            <>
              <AdminCard title="SMTP Configuration" subtitle="Configure your VPS email server (e.g. aaPanel).">
                {smtpLoading ? (
                  <div className="flex h-32 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <FormField label="SMTP Host" required>
                        <input
                          value={smtp.host}
                          onChange={(e) => { setSmtp({ ...smtp, host: e.target.value }); setSmtpDirty(true); }}
                          className={adminInput}
                          placeholder="e.g. mail.yourdomain.com"
                        />
                      </FormField>
                      <FormField label="Port" required>
                        <input
                          type="number"
                          value={smtp.port}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setSmtp({
                              ...smtp,
                              port: val,
                              secure: val === 465 // Auto-enable secure for SSL port
                            });
                            setSmtpDirty(true);
                          }}
                          className={adminInput}
                        />
                      </FormField>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <FormField label="Username / Email" required>
                        <input
                          value={smtp.user}
                          onChange={(e) => { setSmtp({ ...smtp, user: e.target.value }); setSmtpDirty(true); }}
                          className={adminInput}
                        />
                      </FormField>
                      <FormField label="Password" required>
                        <input
                          type="password"
                          value={smtp.pass}
                          onChange={(e) => { setSmtp({ ...smtp, pass: e.target.value }); setSmtpDirty(true); }}
                          className={adminInput}
                        />
                      </FormField>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <FormField label="From Name">
                        <input
                          value={smtp.fromName}
                          onChange={(e) => { setSmtp({ ...smtp, fromName: e.target.value }); setSmtpDirty(true); }}
                          className={adminInput}
                        />
                      </FormField>
                      <FormField label="From Email" hint="Leave empty to use Username.">
                        <input
                          value={smtp.fromEmail}
                          onChange={(e) => { setSmtp({ ...smtp, fromEmail: e.target.value }); setSmtpDirty(true); }}
                          className={adminInput}
                        />
                      </FormField>
                    </div>

                    <Toggle
                      label="Use Secure Connection (SSL/TLS)"
                      description="Usually required for port 465. Port 587 usually uses STARTTLS (Secure = Off)."
                      checked={smtp.secure}
                      onChange={(val) => { setSmtp({ ...smtp, secure: val }); setSmtpDirty(true); }}
                    />
                  </div>
                )}
              </AdminCard>

              <AdminCard title="Test Connection" subtitle="Send a test email to verify your settings.">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <input
                      type="email"
                      placeholder="Recipient email address"
                      value={testRecipient}
                      onChange={(e) => setTestRecipient(e.target.value)}
                      className={adminInput}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={testSmtp}
                      disabled={testingEmail || !smtp.host || smtpDirty}
                      className={cn(adminButton.secondary, "sm:w-auto")}
                    >
                      {testingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Send Test Email
                    </button>
                  </div>
                </div>
                {smtpDirty && (
                  <p className="mt-2 text-[11px] font-bold text-amber-600">
                    Save your changes before testing the connection.
                  </p>
                )}
              </AdminCard>
            </>
          )}
        </div>
      </div>

      <p className="mt-4 text-[11.5px] font-medium leading-relaxed text-slate-400">
        You are viewing <span className="font-bold text-slate-500">{activeTab.label}</span>.
        All settings are saved to the database and utilized throughout the application.
      </p>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a team member"
        subtitle="They will receive an email with a link to set up their account."
        footer={
          <>
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className={adminButton.secondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleInvite}
              disabled={inviting || !inviteEmail}
              className={adminButton.primary}
            >
              {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send invite
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormField label="Email" required>
            <input
              type="email"
              placeholder="name@novashop.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className={adminInput}
            />
          </FormField>
          <FormField label="Role" hint="Owners can change billing and remove admins.">
            <select
              className={adminInput}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AdminRole)}
            >
              {(Object.keys(roleAbilities) as AdminRole[]).map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </FormField>
        </div>
      </Modal>

      <Modal
        open={removing != null}
        onClose={() => setRemoving(null)}
        title="Remove access"
        subtitle={removing?.email}
        footer={
          <>
            <button
              type="button"
              onClick={() => setRemoving(null)}
              className={adminButton.secondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (removing) setUsers((current) => current.filter((user) => user.id !== removing.id));
                setRemoving(null);
              }}
              className={adminButton.danger}
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          </>
        }
      >
        <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">
          {removing?.name} loses access to the admin panel. This affects the current session
          only — the team list comes from a static module.
        </p>
      </Modal>

      {/* Puter AI SEO Generator Modal */}
      <Modal
        open={seoAiModalOpen}
        onClose={() => !seoAiGenerating && setSeoAiModalOpen(false)}
        title="AI SEO & Branding Generator"
        subtitle="Type your idea or store focus. Puter AI will craft a high-converting browser title, tagline, and meta description."
        footer={
          <>
            <button
              type="button"
              onClick={() => setSeoAiModalOpen(false)}
              disabled={seoAiGenerating}
              className={adminButton.secondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleGenerateSeoWithAi}
              disabled={seoAiGenerating || !seoAiIdea.trim()}
              className={cn(
                adminButton.primary,
                'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white'
              )}
            >
              {seoAiGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Generate Content</span>
                </>
              )}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField
            label="Your Store Idea or Niche"
            required
            hint="Describe what you sell, target audience, delivery benefits, or your unique style."
          >
            <textarea
              rows={4}
              value={seoAiIdea}
              onChange={(e) => setSeoAiIdea(e.target.value)}
              placeholder="e.g. Premium gaming gear, keyboards and tech electronics in Morocco with 24h express delivery and cash on delivery."
              className={cn(adminInput, 'min-h-[100px] resize-y py-2.5 leading-relaxed')}
              disabled={seoAiGenerating}
            />
          </FormField>

          {seoAiError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {seoAiError}
            </div>
          )}

          <div className="rounded-xl bg-purple-50/70 border border-purple-100 p-3.5 text-xs text-purple-900 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5 text-purple-700">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              Powered by Puter AI
            </p>
            <p className="text-purple-600 leading-relaxed font-normal">
              No API keys needed. Generates a click-worthy browser title, punchy tagline, and high-converting meta description customized for {form.storeName || 'your store'}.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}

function SecurityNote({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[12.5px] font-black text-slate-900">{title}</span>
        <span className="block text-[11.5px] font-medium leading-relaxed text-slate-400">
          {body}
        </span>
      </span>
    </li>
  );
}

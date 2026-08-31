'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  Building2,
  Check,
  CreditCard,
  Eye,
  Globe,
  KeyRound,
  Landmark,
  Layers,
  LayoutGrid,
  Loader2,
  Mail,
  Plug,
  Plus,
  Receipt,
  RotateCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Truck,
  UserCog,
  Users,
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
import { SHIPPING_METHODS, SHIPPING_ZONES } from '@/lib/content';
import { formatCurrency, formatDate, getCurrencySymbol } from '@/lib/format';
import { cn } from '@/lib/utils';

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
    fromName: 'NovaShop Support',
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
    storeName: 'NovaShop',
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
  });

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
      if (!res.ok) throw new Error('Failed to save general settings');
      const data = await res.json();
      if (data.settings) {
        setForm(data.settings);
        setSaved(true);
        setDirty(false);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to save settings.');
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
                  <FormField label="Support email" required>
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
                    Connect OpenAI in the Integrations page to enable automatic localization.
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
                title="Methods on the storefront"
                subtitle="Published on /shipping"
                bodyClassName="p-0"
              >
                <ul className="divide-y divide-slate-100">
                  {SHIPPING_METHODS.map((method) => (
                    <li key={method.name} className="px-4 py-3.5 sm:px-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-[12.5px] font-black text-slate-900">
                          {method.name}
                        </span>
                        <span className="text-[12px] font-bold text-purple-600">{method.cost}</span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">{method.speed}</p>
                      <p className="mt-1 text-[11.5px] font-medium leading-relaxed text-slate-400">
                        {method.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </AdminCard>

              <AdminCard title="Zones" subtitle={`${SHIPPING_ZONES.length} zones served`} bodyClassName="p-0">
                <ul className="divide-y divide-slate-100">
                  {SHIPPING_ZONES.map((zone) => (
                    <li key={zone.zone} className="px-4 py-3 sm:px-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-[12.5px] font-black text-slate-900">{zone.zone}</span>
                        <span className="text-[12px] font-bold text-slate-700">{zone.from}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] font-medium text-slate-400">
                        {zone.countries}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold text-slate-400">{zone.time}</p>
                    </li>
                  ))}
                </ul>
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
                              placeholder="NovaShop SARL"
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

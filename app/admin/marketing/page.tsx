'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  Check,
  Mail,
  Megaphone,
  MousePointerClick,
  Plus,
  Send,
  Sparkles,
  Target,
  Users,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  DataTable,
  FormField,
  Modal,
  StatCard,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
  type BadgeTone,
  type Column,
} from '@/components/admin/ui/AdminUI';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type CampaignChannel = 'email' | 'push' | 'sms';
type CampaignStatus = 'sent' | 'scheduled' | 'draft' | 'paused';

interface Campaign {
  id: number;
  name: string;
  channel: CampaignChannel;
  status: CampaignStatus;
  audience: string;
  sent: number;
  opened: number;
  clicked: number;
  revenue: number;
  date: string;
}

const CHANNEL_META: Record<
  CampaignChannel,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  email: { label: 'Email', icon: Mail },
  push: { label: 'Push Notification', icon: Bell },
  sms: { label: 'SMS', icon: Send },
};

const STATUS_META: Record<CampaignStatus, { label: string; tone: BadgeTone }> = {
  sent: { label: 'Sent', tone: 'emerald' },
  scheduled: { label: 'Scheduled', tone: 'sky' },
  draft: { label: 'Draft', tone: 'slate' },
  paused: { label: 'Paused', tone: 'amber' },
};

const INITIAL_CAMPAIGNS: Campaign[] = [
  { id: 1, name: 'Flash weekend promotion', channel: 'email', status: 'sent', audience: 'All subscribers', sent: 48, opened: 26, clicked: 12, revenue: 1420, date: '2026-08-28' },
  { id: 2, name: 'Back in stock alert', channel: 'push', status: 'sent', audience: 'VIP tier', sent: 18, opened: 12, clicked: 7, revenue: 680, date: '2026-08-25' },
];

interface Automation {
  id: number;
  name: string;
  trigger: string;
  channel: CampaignChannel;
  active: boolean;
  sent: number;
  revenue: number;
}

const AUTOMATIONS: Automation[] = [
  { id: 1, name: 'Welcome series', trigger: 'Account created', channel: 'email', active: true, sent: 9140, revenue: 48210 },
  { id: 2, name: 'Abandoned bag', trigger: 'Bag idle for 4 hours', channel: 'email', active: true, sent: 18420, revenue: 96180 },
  { id: 3, name: 'Post-purchase review request', trigger: '7 days after delivery', channel: 'email', active: true, sent: 6820, revenue: 0 },
  { id: 4, name: 'Back in stock', trigger: 'Waitlisted item restocked', channel: 'push', active: true, sent: 4190, revenue: 28940 },
  { id: 5, name: 'Win-back', trigger: '90 days without an order', channel: 'email', active: false, sent: 2180, revenue: 11420 },
  { id: 6, name: 'Birthday reward', trigger: 'Customer birthday', channel: 'sms', active: false, sent: 0, revenue: 0 },
];

export default function AdminMarketingPage() {
  const at = useAdminTranslation();
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [customers, setCustomers] = useState<{ id: number; name: string; email: string; tier: string; spent: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [composeOpen, setComposeOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [flows, setFlows] = useState<Record<number, boolean>>({});
  const [channel, setChannel] = useState<CampaignChannel | 'all'>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [campRes, custRes] = await Promise.all([
        fetch('/api/admin/marketing/campaigns', { cache: 'no-store' }),
        fetch('/api/admin/customers', { cache: 'no-store' }),
      ]);

      if (campRes.ok) {
        const cData = await campRes.json();
        if (Array.isArray(cData.campaigns) && cData.campaigns.length > 0) {
          const mapped: Campaign[] = cData.campaigns.map((c: any) => ({
            id: c.id,
            name: c.name,
            channel: c.channel || 'email',
            status: c.status || 'sent',
            audience: c.audience || 'All subscribers',
            sent: c.sentCount || 0,
            opened: c.openedCount || 0,
            clicked: c.clickedCount || 0,
            revenue: c.revenue || 0,
            date: c.createdAt ? c.createdAt.slice(0, 10) : '2026-08-31',
          }));
          setCampaigns(mapped);
        }
      }

      if (custRes.ok) {
        const custData = await custRes.json();
        if (Array.isArray(custData.customers)) {
          setCustomers(custData.customers);
        }
      }
    } catch {
      // Keep initial fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const flowActive = (automation: Automation) => flows[automation.id] ?? automation.active;

  const rows = useMemo(
    () => campaigns.filter((c) => channel === 'all' || c.channel === channel),
    [campaigns, channel]
  );

  const sentCampaigns = campaigns.filter((campaign) => campaign.status === 'sent');
  const totalSent = sentCampaigns.reduce((sum, campaign) => sum + campaign.sent, 0);
  const totalOpened = sentCampaigns.reduce((sum, campaign) => sum + campaign.opened, 0);
  const totalClicked = sentCampaigns.reduce((sum, campaign) => sum + campaign.clicked, 0);
  const attributed =
    sentCampaigns.reduce((sum, campaign) => sum + campaign.revenue, 0) +
    AUTOMATIONS.filter(flowActive).reduce((sum, flow) => sum + flow.revenue, 0);

  /** Segments calculated off the real live database customer dataset */
  const segments = useMemo(() => {
    const vip = customers.filter((c) => c.tier === 'vip');
    const returning = customers.filter((c) => c.tier === 'returning');
    const fresh = customers.filter((c) => c.tier === 'new');
    const bigSpenders = customers.filter((c) => (c.spent || 0) >= 500);
    return [
      { name: 'All subscribers', count: customers.length, note: 'All database customer accounts', tone: 'slate' as BadgeTone },
      { name: 'VIP tier', count: vip.length, note: 'Highest lifetime value customers', tone: 'purple' as BadgeTone },
      { name: 'Returning', count: returning.length, note: 'Two or more orders', tone: 'sky' as BadgeTone },
      { name: 'New in 30 days', count: fresh.length, note: 'Newly registered shoppers', tone: 'emerald' as BadgeTone },
      { name: 'High spenders', count: bigSpenders.length, note: 'Spent $500 or more in store', tone: 'amber' as BadgeTone },
    ];
  }, [customers]);

  const columns: Column<Campaign>[] = [
    {
      key: 'name',
      header: 'Campaign',
      sortValue: (campaign) => campaign.name,
      render: (campaign) => {
        const Icon = CHANNEL_META[campaign.channel]?.icon || Mail;
        return (
          <span className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold text-slate-900">{campaign.name}</span>
              <span className="block truncate text-[11px] text-slate-400">
                {campaign.audience}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (campaign) => campaign.status,
      render: (campaign) => {
        const meta = STATUS_META[campaign.status] || STATUS_META.sent;
        return <StatusBadge label={at(meta.label)} tone={meta.tone} dot />;
      },
    },
    {
      key: 'sent',
      header: 'Delivered',
      sortValue: (campaign) => campaign.sent,
      align: 'right',
      hideOnMobile: true,
      render: (campaign) =>
        campaign.sent > 0 ? formatNumber(campaign.sent) : <span className="text-slate-300">—</span>,
    },
    {
      key: 'open',
      header: 'Open rate',
      sortValue: (campaign) => (campaign.sent > 0 ? campaign.opened / campaign.sent : -1),
      align: 'right',
      hideOnMobile: true,
      render: (campaign) =>
        campaign.sent > 0 ? (
          <span className="font-bold text-slate-700">
            {((campaign.opened / campaign.sent) * 100).toFixed(1)}%
          </span>
        ) : (
          <span className="text-slate-300">—</span>
        ),
    },
    {
      key: 'click',
      header: 'Click rate',
      sortValue: (campaign) => (campaign.sent > 0 ? campaign.clicked / campaign.sent : -1),
      align: 'right',
      render: (campaign) =>
        campaign.sent > 0 ? (
          <span className="font-bold text-slate-700">
            {((campaign.clicked / campaign.sent) * 100).toFixed(1)}%
          </span>
        ) : (
          <span className="text-slate-300">—</span>
        ),
    },
    {
      key: 'date',
      header: 'Date',
      sortValue: (campaign) => campaign.date,
      align: 'right',
      hideOnMobile: true,
      render: (campaign) => formatDate(campaign.date),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={at("Marketing & Campaigns")}
        subtitle={`${formatNumber(totalSent)} messages delivered across email and customer push notifications.`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBroadcastOpen(true)}
              className={adminButton.secondary}
            >
              <Bell className="h-4 w-4" />
              {at("Broadcast Push")}</button>
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className={adminButton.primary}
            >
              <Plus className="h-4 w-4" />
              {at("New campaign")}</button>
          </div>
        }
      />

      {notice && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-600 hover:text-emerald-900">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600" />
            {error}
          </span>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:text-rose-900">
            ×
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={at("Messages sent")}
          value={formatNumber(totalSent)}
          hint={at("across all campaigns")}
        />
        <StatCard
          label={at("Avg. open rate")}
          value={totalSent > 0 ? `${((totalOpened / totalSent) * 100).toFixed(1)}%` : '—'}
          hint={at("emails and push views")}
        />
        <StatCard
          label={at("Avg. click rate")}
          value={totalSent > 0 ? `${((totalClicked / totalSent) * 100).toFixed(1)}%` : '—'}
          hint={at("taps on links")}
        />
        <StatCard
          label={at("Active audience")}
          value={formatNumber(customers.length)}
          hint={at("registered store shoppers")}
        />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <AdminCard
            title={at("Campaigns")}
            subtitle={`${campaigns.length} marketing broadcasts created`}
            actions={
              <div className="flex gap-1 overflow-x-auto no-scrollbar">
                {(['all', 'email', 'push', 'sms'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChannel(key)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-xs font-bold transition-colors',
                      channel === key
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    )}
                  >
                    {key === 'all' ? at("All") : CHANNEL_META[key].label}
                  </button>
                ))}
              </div>
            }
          >
            <DataTable
              rows={rows}
              columns={columns}
              rowKey={(c) => c.id}
              initialSort={{ key: 'date', dir: 'desc' }}
            />
          </AdminCard>

          <AdminCard
            title={at("Automated flows")}
            subtitle={at("Triggered automatically by customer actions in the store")}
          >
            <ul className="divide-y divide-slate-100">
              {AUTOMATIONS.map((flow) => {
                const Icon = CHANNEL_META[flow.channel].icon;
                const active = flowActive(flow);
                return (
                  <li key={flow.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-slate-900">{flow.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{flow.trigger}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="hidden sm:block text-end text-[11px] text-slate-400">
                        <span className="font-bold text-slate-700">{formatNumber(flow.sent)}</span> {at("sent")}</span>
                      <Toggle
                        checked={active}
                        onChange={(next) => setFlows((prev) => ({ ...prev, [flow.id]: next }))}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </AdminCard>
        </div>

        <div className="space-y-3">
          <AdminCard title={at("Audience Segments")} subtitle={at("Built live from real store accounts")}>
            <ul className="space-y-2.5">
              {segments.map((seg) => (
                <li
                  key={seg.name}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{seg.name}</span>
                      <StatusBadge label={`${seg.count}`} tone={seg.tone} />
                    </div>
                    <p className="text-[10.5px] text-slate-400">{seg.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposeOpen(true)}
                    className="text-[11px] font-bold text-purple-600 hover:text-purple-700"
                  >
                    {at("Target")}</button>
                </li>
              ))}
            </ul>
          </AdminCard>

          <AdminCard title={at("Tips & Campaign Ideas")}>
            <ul className="space-y-2.5 text-xs">
              <li className="rounded-xl bg-purple-50 p-3 text-purple-900">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-purple-600" /> {at("Flash Deals")}</p>
                <p className="mt-1 text-[11px] text-purple-700 leading-relaxed">
                  {at("Send limited-time offers with a link to")}<code>{at("/deals")}</code> {at("to drive high immediate conversions.")}</p>
              </li>
              <li className="rounded-xl bg-slate-50 p-3 text-slate-700">
                <p className="font-bold flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-slate-600" /> {at("Instant Push")}</p>
                <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                  {at("In-app push notifications appear directly in the shopper top bar and customer notification center.")}</p>
              </li>
            </ul>
          </AdminCard>
        </div>
      </div>

      {/* Compose Campaign Modal */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title={at("New Marketing Campaign")}
        subtitle={at("Deliver a real marketing email or push notification to customers.")}
      >
        <ComposeForm
          segments={segments.map((s) => s.name)}
          onDone={(msg) => {
            setComposeOpen(false);
            setNotice(msg);
            setTimeout(() => setNotice(null), 4000);
            void loadData();
          }}
          onError={(err) => {
            setError(err);
          }}
        />
      </Modal>

      {/* Broadcast In-App Push Modal */}
      <Modal
        open={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
        title={at("Broadcast In-App Push Notification")}
        subtitle={at("Delivers a real-time notification to all registered customer accounts.")}
      >
        <BroadcastForm
          onDone={() => {
            setBroadcastOpen(false);
            setNotice('Broadcast notification delivered successfully to customer accounts.');
            setTimeout(() => setNotice(null), 4000);
            void loadData();
          }}
        />
      </Modal>
    </>
  );
}

function ComposeForm({
  segments,
  onDone,
  onError,
}: {
  segments: string[];
  onDone: (msg: string) => void;
  onError: (err: string) => void;
}) {
  const at = useAdminTranslation();
  const [channel, setChannel] = useState<CampaignChannel>('email');
  const [name, setName] = useState('');
  const [audience, setAudience] = useState(segments[0] || 'All subscribers');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [linkUrl, setLinkUrl] = useState('/deals');
  const [buttonText, setButtonText] = useState('Shop Now');
  const [testEmail, setTestEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/marketing/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          channel,
          audience,
          subject: channel === 'email' ? subject || name : name,
          message,
          linkUrl,
          buttonText,
          testRecipient: testEmail ? testEmail.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch marketing campaign');

      onDone(
        `Campaign "${name}" sent successfully to ${data.sentCount} recipient(s)!`
      );
    } catch (err: any) {
      onError(err.message || 'Failed to send campaign');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <p className="mb-1.5 text-[11.5px] font-black uppercase tracking-wider text-slate-500">
          {at("Delivery Channel")}</p>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(CHANNEL_META) as CampaignChannel[]).map((key) => {
            const meta = CHANNEL_META[key];
            const Icon = meta.icon;
            const active = channel === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setChannel(key)}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-bold transition-colors',
                  active
                    ? 'border-purple-600 bg-purple-50 text-purple-700'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200'
                )}
              >
                <Icon className="h-4 w-4" />
                {at(meta.label)}
              </button>
            );
          })}
        </div>
      </div>

      <FormField label={at("Campaign Name")} required>
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={at("e.g. Flash Autumn Sale")}
          className={adminInput}
        />
      </FormField>

      <FormField label={at("Target Audience")}>
        <select
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          className={adminInput}
        >
          {segments.map((segment) => (
            <option key={segment} value={segment}>
              {segment}
            </option>
          ))}
        </select>
      </FormField>

      {channel === 'email' && (
        <FormField label={at("Email Subject Line")} required>
          <input
            required
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder={at("Exclusive VIP savings inside — 30% OFF this weekend")}
            className={adminInput}
          />
        </FormField>
      )}

      <FormField
        label={channel === 'email' ? at("Email Body / Message") : at("Notification Message")}
        required
      >
        <textarea
          required
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder={at("Write the message content sent to customers…")}
          className={cn(adminInput, 'min-h-24 resize-y py-2.5 leading-relaxed')}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label={at("Action Button Text")}>
          <input
            value={buttonText}
            onChange={(e) => setButtonText(e.target.value)}
            placeholder={at("Shop Sale")}
            className={adminInput}
          />
        </FormField>
        <FormField label={at("Link Destination")}>
          <input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder={at("/deals")}
            className={adminInput}
          />
        </FormField>
      </div>

      {channel === 'email' && (
        <FormField label={at("Send Test Email (Optional)")} hint={at("Provide your email to test before broadcasting.")}>
          <input
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder={at("you@domain.com")}
            className={adminInput}
          />
        </FormField>
      )}

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <button
          type="submit"
          disabled={busy}
          className={adminButton.primary}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {testEmail ? at("Send Test Email") : at("Dispatch Campaign")}
        </button>
      </div>
    </form>
  );
}

function BroadcastForm({ onDone }: { onDone: () => void }) {
  const at = useAdminTranslation();
  const [kind, setKind] = useState('promo');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [href, setHref] = useState('/deals');
  const [action, setAction] = useState('View Deal');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/broadcast-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, title, body, href, action }),
      });
      if (res.ok) {
        onDone();
      }
    } catch {
      alert('Failed to broadcast notification.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <FormField label={at("Category")}>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={adminInput}>
          <option value="promo">{at("Offer / Promo")}</option>
          <option value="order">{at("Order Update")}</option>
          <option value="wishlist">{at("Wishlist")}</option>
          <option value="account">{at("Account Alert")}</option>
          <option value="system">{at("System Message")}</option>
        </select>
      </FormField>
      <FormField label={at("Title")} required>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={at("Weekend Flash Sale!")}
          className={adminInput}
          required
        />
      </FormField>
      <FormField label={at("Content")} required>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={at("Get up to 50% off on all electronics starting tonight...")}
          className={cn(adminInput, 'min-h-24 py-2.5')}
          required
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label={at("Link Destination")}>
          <input
            value={href}
            onChange={(e) => setHref(e.target.value)}
            placeholder={at("/deals")}
            className={adminInput}
          />
        </FormField>
        <FormField label={at("Button Label")}>
          <input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder={at("See deals")}
            className={adminInput}
          />
        </FormField>
      </div>
      <div className="flex justify-end pt-3 border-t border-slate-100">
        <button type="submit" disabled={busy} className={adminButton.primary}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {at("Broadcast to Customers")}</button>
      </div>
    </form>
  );
}

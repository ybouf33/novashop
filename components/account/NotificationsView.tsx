'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellOff,
  CheckCheck,
  ChevronRight,
  Package,
  Settings2,
  ShieldAlert,
  Tag,
  Heart,
  Trash2,
  X,
} from 'lucide-react';
import { SidebarPageLayout } from '@/components/layout/SidebarPageLayout';
import { useToast } from '@/context/ToastContext';
import { useT } from '@/context/LocaleContext';
import {
  relativeTime,
  type AppNotification,
  type NotificationKind,
} from '@/lib/notifications';
import { formatTextCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

const KIND_META: Record<
  NotificationKind,
  { icon: typeof Bell; tint: string; labelKey: string }
> = {
  order: { icon: Package, tint: 'bg-purple-50 text-purple-600', labelKey: 'notifications.filterOrders' },
  promo: { icon: Tag, tint: 'bg-amber-50 text-amber-600', labelKey: 'notifications.filterOffers' },
  wishlist: { icon: Heart, tint: 'bg-rose-50 text-rose-500', labelKey: 'notifications.filterWishlist' },
  account: { icon: ShieldAlert, tint: 'bg-sky-50 text-sky-600', labelKey: 'notifications.filterAccount' },
  system: { icon: Settings2, tint: 'bg-slate-100 text-slate-500', labelKey: 'notifications.filterSystem' },
};

const FILTER_ITEMS: { id: 'all' | NotificationKind; labelKey: string }[] = [
  { id: 'all', labelKey: 'notifications.filterAll' },
  { id: 'order', labelKey: 'notifications.filterOrders' },
  { id: 'promo', labelKey: 'notifications.filterOffers' },
  { id: 'wishlist', labelKey: 'notifications.filterWishlist' },
  { id: 'account', labelKey: 'notifications.filterAccount' },
];

export function NotificationsView() {
  const t = useT();
  const { addToast } = useToast();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | NotificationKind>('all');
  const [isPrefsModalOpen, setIsPrefsModalOpen] = useState(false);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    'order-updates': true,
    'price-drops': true,
    'offers': false,
    'security': true,
  });

  const preferenceItems = useMemo(() => [
    { id: 'order-updates', label: t('notifications.prefOrders'), body: t('notifications.prefOrdersBody'), on: true },
    { id: 'price-drops', label: t('notifications.prefPriceDrops'), body: t('notifications.prefPriceDropsBody'), on: true },
    { id: 'offers', label: t('notifications.prefSales'), body: t('notifications.prefSalesBody'), on: false },
    { id: 'security', label: t('notifications.prefSecurity'), body: t('notifications.prefSecurityBody'), on: true, locked: true },
  ], [t]);

  const loadNotifications = async () => {
    try {
      const res = await fetch('/api/customer/notifications');
      const data = await res.json();
      if (data.notifications) {
        setItems(data.notifications);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Relative timestamps are computed from a clock captured after mount.
   */
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    void loadNotifications();
    return () => window.clearInterval(timer);
  }, []);

  const unread = items.filter((item) => !item.read).length;

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.kind === filter)),
    [items, filter]
  );

  const markAllRead = async () => {
    if (!unread) return;
    try {
      const res = await fetch('/api/customer/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      });
      if (res.ok) {
        setItems((current) => current.map((item) => ({ ...item, read: true })));
        addToast({
          type: 'success',
          title: t('notifications.allCaughtUp'),
          subtitle: t('notifications.markedAsRead', { count: unread }),
        });
      }
    } catch (err) {
      addToast({ type: 'info', title: 'Failed to mark as read' });
    }
  };

  const clearAll = async () => {
    if (!items.length) return;
    try {
      const res = await fetch('/api/customer/notifications?all=1', {
        method: 'DELETE',
      });
      if (res.ok) {
        setItems([]);
        addToast({ type: 'info', title: t('notifications.cleared') });
      }
    } catch (err) {
      addToast({ type: 'info', title: 'Failed to clear notifications' });
    }
  };

  const handleRead = async (id: string | number) => {
    try {
      const res = await fetch('/api/customer/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setItems((current) =>
          current.map((entry) =>
            String(entry.id) === String(id) ? { ...entry, read: true } : entry
          )
        );
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleDismiss = async (id: string | number) => {
    try {
      const res = await fetch(`/api/customer/notifications?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setItems((current) => current.filter((entry) => String(entry.id) !== String(id)));
      }
    } catch (err) {
      console.error('Failed to dismiss:', err);
    }
  };

  return (
    <SidebarPageLayout
      title={t('notifications.title')}
      subtitle={
        unread
          ? t('notifications.unreadSummary', { unread, total: items.length })
          : t('notifications.allReadSummary', { total: items.length })
      }
      breadcrumb={t('notifications.title')}
      trail={[{ label: t('nav.account'), href: '/profile' }]}
      showNewsletter={false}
      actions={
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Mobile Preferences Trigger Button */}
          <button
            type="button"
            onClick={() => setIsPrefsModalOpen(true)}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-purple-200 hover:text-purple-600 transition-colors shadow-2xs active:scale-95"
            title={t('notifications.prefTitle')}
          >
            <Settings2 className="h-4 w-4 text-purple-600" />
          </button>

          {/* Mark All Read */}
          <button
            type="button"
            onClick={markAllRead}
            disabled={!unread}
            className="flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 sm:px-4 text-xs font-bold text-slate-700 transition-colors enabled:hover:border-purple-200 enabled:hover:text-purple-600 disabled:opacity-40 active:scale-95 shadow-2xs"
          >
            <CheckCheck className="h-3.5 w-3.5 text-purple-600" />
            <span className="hidden xs:inline">{t('notifications.markAllRead')}</span>
          </button>

          {/* Clear All */}
          <button
            type="button"
            onClick={clearAll}
            disabled={!items.length}
            className="flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 sm:px-4 text-xs font-bold text-slate-700 transition-colors enabled:hover:border-rose-200 enabled:hover:text-rose-600 disabled:opacity-40 active:scale-95 shadow-2xs"
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            <span className="hidden xs:inline">{t('notifications.clear')}</span>
          </button>
        </div>
      }
    >
      <div className="w-full max-w-full overflow-hidden pb-24 sm:pb-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="w-full min-w-0">
            {/* Filter Tabs Row */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 w-full max-w-full">
              {FILTER_ITEMS.map((option) => {
                const count =
                  option.id === 'all'
                    ? items.length
                    : items.filter((item) => item.kind === option.id).length;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFilter(option.id)}
                    aria-pressed={filter === option.id}
                    className={cn(
                      'flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-bold transition-all active:scale-95',
                      filter === option.id
                        ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-purple-200 hover:text-purple-600'
                    )}
                  >
                    <span>{t(option.labelKey as any)}</span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 text-[10px] font-black',
                        filter === option.id ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Notifications List */}
            {visible.length ? (
              <ul className="mt-4 space-y-2.5 w-full max-w-full">
                {visible.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    now={now}
                    onRead={() => handleRead(item.id)}
                    onDismiss={() => handleDismiss(item.id)}
                  />
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-3xl border border-slate-100 bg-slate-50/60 px-4 sm:px-5 py-12 sm:py-14 text-center w-full">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <BellOff className="h-6 w-6 text-slate-300" />
                </div>
                <h2 className="mt-4 text-base font-black tracking-tight text-slate-900">
                  {items.length
                    ? t('notifications.emptyFilterTitle', { filter: t((FILTER_ITEMS.find((f) => f.id === filter)?.labelKey || 'notifications.filterAll') as any) })
                    : t('notifications.emptyTitle')}
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-xs font-medium leading-relaxed text-slate-400">
                  {items.length
                    ? t('notifications.emptyFilterBody')
                    : t('notifications.emptyBody')}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {items.length ? (
                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className="min-h-10 rounded-full bg-purple-600 px-5 text-xs font-bold text-white transition-colors hover:bg-purple-700 shadow-sm active:scale-95"
                    >
                      {t('notifications.showEverything')}
                    </button>
                  ) : (
                    <Link
                      href="/deals"
                      className="flex min-h-10 items-center rounded-full bg-purple-600 px-5 text-xs font-bold text-white transition-colors hover:bg-purple-700 shadow-sm active:scale-95"
                    >
                      {t('notifications.browseDeals')}
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Desktop Preferences Sidebar Card */}
          <aside className="hidden lg:block lg:sticky lg:top-24 lg:self-start w-full">
            <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs">
              <h2 className="flex items-center gap-2 text-sm font-black tracking-tight text-slate-900">
                <Bell className="h-4 w-4 text-purple-600" />
                <span>{t('notifications.prefTitle')}</span>
              </h2>
              <ul className="mt-4 space-y-3.5">
                {preferenceItems.map((pref) => (
                  <li key={pref.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800">{pref.label}</p>
                      <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-400">
                        {pref.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[pref.id]}
                      aria-label={pref.label}
                      disabled={pref.locked}
                      onClick={() =>
                        setPrefs((current) => ({ ...current, [pref.id]: !current[pref.id] }))
                      }
                      className={cn(
                        'relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors',
                        prefs[pref.id] ? 'bg-purple-600' : 'bg-slate-200',
                        pref.locked && 'cursor-not-allowed opacity-60'
                      )}
                    >
                      <span
                        className={cn(
                          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
                          prefs[pref.id] ? 'translate-x-4.5 rtl:-translate-x-4.5' : 'translate-x-0.5 rtl:-translate-x-0.5'
                        )}
                      />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] font-medium leading-relaxed text-slate-400">
                {t('notifications.prefFooter')}{' '}
                <Link href="/profile" className="font-bold text-purple-600">
                  {t('notifications.accountSettings')}
                </Link>
                .
              </p>
            </section>
          </aside>
        </div>

        {/* Mobile Preferences Bottom Sheet Drawer */}
        {isPrefsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-t-[2rem] sm:rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[85vh] overflow-y-auto no-scrollbar animate-in slide-in-from-bottom duration-300">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-black text-slate-900">
                    {t('notifications.prefTitle')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPrefsModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center font-bold text-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ul className="mt-4 space-y-4">
                {preferenceItems.map((pref) => (
                  <li key={pref.id} className="flex items-start justify-between gap-3 p-2.5 rounded-2xl hover:bg-slate-50 transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800">{pref.label}</p>
                      <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-400">
                        {pref.body}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[pref.id]}
                      aria-label={pref.label}
                      disabled={pref.locked}
                      onClick={() =>
                        setPrefs((current) => ({ ...current, [pref.id]: !current[pref.id] }))
                      }
                      className={cn(
                        'relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors',
                        prefs[pref.id] ? 'bg-purple-600' : 'bg-slate-200',
                        pref.locked && 'cursor-not-allowed opacity-60'
                      )}
                    >
                      <span
                        className={cn(
                          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
                          prefs[pref.id] ? 'translate-x-4.5 rtl:-translate-x-4.5' : 'translate-x-0.5 rtl:-translate-x-0.5'
                        )}
                      />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href="/profile"
                  onClick={() => setIsPrefsModalOpen(false)}
                  className="text-xs font-bold text-purple-600"
                >
                  {t('notifications.accountSettings')} →
                </Link>
                <button
                  type="button"
                  onClick={() => setIsPrefsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-purple-600 text-white font-bold text-xs shadow-md active:scale-95"
                >
                  {t('ui.save') || 'Done'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SidebarPageLayout>
  );
}

/* ---------------------------------------------------------------------- row */

function NotificationRow({
  item,
  now,
  onRead,
  onDismiss,
}: {
  item: AppNotification;
  now: number | null;
  onRead: () => void;
  onDismiss: () => void;
}) {
  const t = useT();
  const meta = KIND_META[item.kind] || KIND_META.system;

  return (
    <li
      className={cn(
        'group relative rounded-2xl sm:rounded-3xl border p-3.5 sm:p-4 transition-all duration-200 hover:shadow-md active:scale-[0.99] w-full max-w-full overflow-hidden',
        item.read ? 'border-slate-100 bg-white' : 'border-purple-200 bg-purple-50/40 shadow-xs'
      )}
    >
      <div className="flex gap-3 sm:gap-3.5 w-full">
        <span
          className={cn(
            'flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl',
            meta.tint
          )}
        >
          <meta.icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] sm:text-[13.5px] font-black leading-snug tracking-tight text-slate-900 break-words">
              {!item.read && (
                <span
                  className="me-1.5 inline-block h-2 w-2 -translate-y-0.5 rounded-full bg-purple-600"
                  aria-label="Unread"
                />
              )}
              {item.title}
            </p>
            <span className="shrink-0 text-[10.5px] sm:text-[11px] font-bold text-slate-400">
              {now === null ? '' : relativeTime(item.at, now)}
            </span>
          </div>

          <p className="mt-1 text-[12px] sm:text-[12.5px] font-medium leading-relaxed text-slate-500 break-words line-clamp-3">
            {formatTextCurrency(item.body)}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {item.href && (
              <Link
                href={item.href}
                onClick={onRead}
                className="flex min-h-8 sm:min-h-9 items-center gap-1 rounded-full bg-purple-600 px-3 sm:px-3.5 text-[11.5px] sm:text-[12px] font-bold text-white transition-colors hover:bg-purple-700 active:scale-95 shadow-2xs"
              >
                <span>{item.action || t('notifications.open')}</span>
                <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            )}
            {!item.read && (
              <button
                type="button"
                onClick={onRead}
                className="min-h-8 sm:min-h-9 rounded-full border border-slate-200 bg-white px-3 text-[11.5px] sm:text-[12px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600 active:scale-95"
              >
                {t('notifications.markRead')}
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-8 sm:min-h-9 rounded-full px-2.5 text-[11.5px] sm:text-[12px] font-bold text-slate-400 transition-colors hover:text-rose-600 active:scale-95"
            >
              {t('notifications.dismiss')}
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

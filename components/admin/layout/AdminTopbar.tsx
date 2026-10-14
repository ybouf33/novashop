'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import { useLocale } from '@/context/LocaleContext';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  ExternalLink,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  X
} from 'lucide-react';
import { adminRouteLabel } from './AdminSidebar';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { formatNotificationText } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DbAdminNotification } from '@/lib/db/queries';

export function AdminTopbar({ onOpenNav }: { onOpenNav: () => void }) {
  const at = useAdminTranslation();
  const { locale, setLocale } = useLocale();
  const pathname = usePathname() ?? '';
  const { user, signOut } = useAdminAuth();
  const { settings } = useStoreSettings();
  const [menu, setMenu] = useState<'none' | 'alerts' | 'user'>('none');
  const [notifications, setNotifications] = useState<DbAdminNotification[]>([]);
  const wrapper = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/admin/notifications');
        const data = await response.json();
        if (data.notifications) setNotifications(data.notifications);
      } catch (err) {
        console.error(err);
      }
    }
    void load();

    // Real-time listener
    const eventSource = new EventSource('/api/admin/notifications/stream');
    eventSource.onmessage = (event) => {
      try {
        const newNotification = JSON.parse(event.data);
        const formatted = {
          ...newNotification,
          body: formatNotificationText(newNotification.body, settings.currency, settings.locale),
        };
        setNotifications(prev => {
          if (prev.some(n => n.id === formatted.id)) return prev;
          return [formatted, ...prev];
        });

        // Optional: Browser notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(formatted.title, { body: formatted.body });
        }
      } catch (err) {
        // Ignore heartbeat or malformed data
      }
    };

    return () => eventSource.close();
  }, []);

  const markRead = async (id: number) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    await fetch('/api/admin/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  };

  // One outside-click listener for both dropdowns.
  useEffect(() => {
    if (menu === 'none') return;
    const onDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setMenu('none');
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menu]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-sm">
      <div ref={wrapper} className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <select aria-label="Admin language / لغة لوحة الإدارة" value={locale} onChange={e => setLocale(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold"><option value="en">English</option><option value="ar">العربية</option></select>
        <button
          type="button"
          onClick={onOpenNav}
          aria-label={at("Open navigation")}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="hidden text-[10px] font-black uppercase tracking-[0.14em] text-slate-400 sm:block">
            {at("VegasTech Admin")}</p>
          <h1 className="truncate text-[14.5px] font-black tracking-tight text-slate-900">
            {at(adminRouteLabel(pathname))}
          </h1>
        </div>

        {/* Desktop-only search: on phones the page's own filters do this job. */}
        <div className="relative hidden w-64 md:block">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            placeholder={at("Search orders, products…")}
            aria-label={at("Search the admin panel")}
            className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 ps-9 pe-3 text-[12.5px] font-medium text-slate-900 transition-colors placeholder:text-slate-400 focus:border-purple-400 focus:bg-white focus:outline-none"
          />
        </div>

        <Link
          href="/admin/products/new"
          className="hidden min-h-10 items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700 sm:flex"
        >
          <Plus className="h-4 w-4" />
          {at("New product")}</Link>

        {/* Alerts */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((current) => (current === 'alerts' ? 'none' : 'alerts'))}
            aria-label={at("Alerts")}
            aria-expanded={menu === 'alerts'}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute end-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {menu === 'alerts' && (
            <div className="animate-in fade-in slide-in-from-top-1 absolute end-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl duration-150 z-50">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                  {at("Notifications")}</p>
              </div>
              <ul className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <li className="px-4 py-8 text-center text-[12px] text-slate-400">
                    {at("No notifications yet.")}</li>
                ) : (
                  notifications.map((n) => (
                    <li key={n.id} className={cn("group relative", !n.read && "bg-purple-50/30")}>
                      <Link
                        href={n.href || '#'}
                        onClick={() => {
                          setMenu('none');
                          if (!n.read) markRead(n.id);
                        }}
                        className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50"
                      >
                        <div className={cn(
                          "mt-1 h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                          n.kind === 'order' ? "bg-emerald-50 text-emerald-600" : "bg-purple-50 text-purple-600"
                        )}>
                          <ShoppingBag className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-bold text-slate-900 leading-tight mb-0.5">
                            {n.title}
                          </p>
                          <p className="text-[11.5px] text-slate-500 leading-normal line-clamp-2">
                            {formatNotificationText(n.body, settings.currency, settings.locale)}
                          </p>
                          <p className="mt-1 text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                            {new Date(n.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </Link>
                      {!n.read && (
                        <button
                          onClick={() => markRead(n.id)}
                          className="absolute end-3 top-3 h-2 w-2 rounded-full bg-purple-600 shadow-sm"
                          title={at("Mark as read")}
                        />
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        {/* User */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((current) => (current === 'user' ? 'none' : 'user'))}
            aria-expanded={menu === 'user'}
            className="flex min-h-10 items-center gap-2 rounded-xl px-1.5 transition-colors hover:bg-slate-100"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-[11px] font-black text-white">
              {user?.initials ?? 'NS'}
            </span>
            <span className="hidden text-start sm:block">
              <span className="block text-[12px] font-black leading-tight text-slate-900">
                {user?.name ?? 'Admin'}
              </span>
              <span className="block text-[10.5px] font-bold text-slate-400">
                {user?.role ?? 'Owner'}
              </span>
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
          </button>

          {menu === 'user' && (
            <div className="animate-in fade-in slide-in-from-top-1 absolute end-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-xl duration-150">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="text-[12.5px] font-black text-slate-900">{user?.name}</p>
                <p className="truncate text-[11px] font-medium text-slate-400">{user?.email}</p>
              </div>
              <div className="p-1.5">
                <Link
                  href="/admin/settings"
                  onClick={() => setMenu('none')}
                  className="flex min-h-9 items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-bold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  <Settings className="h-4 w-4 text-slate-400" />
                  {at("Settings")}</Link>
                <Link
                  href="/"
                  onClick={() => setMenu('none')}
                  className="flex min-h-9 items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-bold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  <ExternalLink className="h-4 w-4 text-slate-400" />
                  {at("View storefront")}</Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenu('none');
                    signOut();
                  }}
                  className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-bold text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  {at("Sign out")}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

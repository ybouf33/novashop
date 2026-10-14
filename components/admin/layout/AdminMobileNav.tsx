'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * Slide-in admin navigation for phones and tablets, where `AdminSidebar` is
 * hidden. Reuses `ADMIN_NAV` so the two never drift apart.
 */

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Store, X } from 'lucide-react';
import { ADMIN_NAV, AdminNavLink, resolveAdminActiveHref } from './AdminSidebar';
import { useAdminAuth } from '@/context/AdminAuthContext';

export function AdminMobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const at = useAdminTranslation();
  const pathname = usePathname() ?? '';
  const activeHref = resolveAdminActiveHref(pathname);
  const { user, signOut } = useAdminAuth();

  // Escape closes, and the body cannot scroll behind the sheet.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <button
        type="button"
        aria-label={at("Close navigation")}
        onClick={onClose}
        className="animate-in fade-in absolute inset-0 bg-slate-900/60 duration-200"
      />

      <div className="animate-in slide-in-from-start-1 fade-in absolute inset-y-0 start-0 flex w-[290px] max-w-[85vw] flex-col bg-slate-900 duration-200">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-600 text-[13px] font-black text-white">
            N
          </span>
          <span className="text-[15px] font-black tracking-tight text-white">{at("VegasTech")}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={at("Close navigation")}
            className="ms-auto flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-6">
          {ADMIN_NAV.map((section) => (
            <div key={section.title} className="mt-5 first:mt-1">
              <p className="px-3 pb-2 text-[9.5px] font-black uppercase tracking-[0.14em] text-slate-500">
                {at(section.title)}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.href}>
                    <AdminNavLink
                      item={item}
                      active={item.href === activeHref}
                      onNavigate={onClose}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-0.5 border-t border-white/5 p-3">
          {user && (
            <p className="px-3 pb-1.5 text-[11px] font-bold text-slate-500">
              {user.name} · {user.role}
            </p>
          )}
          <Link
            href="/"
            onClick={onClose}
            className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-[12.5px] font-bold text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Store className="h-4 w-4" />
            {at("View storefront")}</Link>
          <button
            type="button"
            onClick={() => {
              onClose();
              signOut();
            }}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-[12.5px] font-bold text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            {at("Sign out")}</button>
        </div>
      </div>
    </div>
  );
}

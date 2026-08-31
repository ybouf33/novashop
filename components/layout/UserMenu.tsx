'use client';

/**
 * The navbar's account control.
 *
 * Signed in it shows the shopper's initials, name and a dropdown of the account
 * destinations plus sign-out. Signed out it collapses to a single "Sign in"
 * button that remembers the current page via `?next=`, so signing in returns
 * you to where you were. While the cookie session is still being checked it
 * renders a neutral placeholder rather than briefly claiming you are a guest.
 */

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, LogIn, LogOut, UserPlus } from 'lucide-react';
import { USER_ITEMS } from './Sidebar';
import { useCustomerAuth } from '@/context/CustomerAuthContext';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

export function UserMenu({ className }: { className?: string }) {
  const { user, isLoading, signOut } = useCustomerAuth();
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const t = useT();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click, on Escape, and whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (isLoading) {
    return (
      <span
        className={cn('hidden h-9 w-9 shrink-0 animate-pulse rounded-full bg-slate-100 sm:block', className)}
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    // `next` keeps the shopper's place; guarded pages already append their own.
    const next = pathname.startsWith('/login') ? '/profile' : pathname;
    return (
      <Link
        href={`/login?next=${encodeURIComponent(next)}`}
        className={cn(
          'flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-purple-600 px-3.5 text-[12.5px] font-bold text-white transition-colors hover:bg-purple-700 sm:px-4 sm:text-[13px]',
          className
        )}
      >
        <LogIn className="h-4 w-4 rtl:rotate-180" />
        <span>{t('auth.signIn')}</span>
      </Link>
    );
  }

  const firstName = user.name.split(' ')[0];

  return (
    <div ref={containerRef} className={cn('relative shrink-0', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="group flex items-center gap-2 rounded-full py-1 ps-1 pe-1.5 transition-colors hover:bg-slate-50"
      >
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.name}
            className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-purple-100 shadow-xs"
          />
        ) : (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-[11px] font-black text-white ring-1 ring-purple-100">
            {user.initials}
          </span>
        )}
        <span className="hidden max-w-[8rem] truncate text-sm font-medium text-slate-800 group-hover:text-purple-600 lg:inline">
          {firstName}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-slate-600 transition-transform group-hover:text-purple-600',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-in fade-in zoom-in-95 absolute end-0 top-full z-50 mt-2 w-64 origin-top-end overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl duration-150"
        >
          <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <p className="truncate text-[13px] font-black text-slate-900">{user.name}</p>
            <p className="truncate text-[11.5px] font-medium text-slate-400">{user.email}</p>
          </div>

          <ul className="p-1.5">
            {USER_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-bold text-slate-600 transition-colors hover:bg-purple-50 hover:text-purple-700"
                >
                  <item.icon className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="truncate">{t(item.key)}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="border-t border-slate-100 p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-bold text-rose-600 transition-colors hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4 shrink-0 rtl:rotate-180" />
              {t('auth.signOut')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Sign-in / create-account pair for the mobile drawer's guest state. */
export function GuestPrompt({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname() ?? '/';
  const t = useT();
  const next = encodeURIComponent(pathname);

  return (
    <div className="rounded-[1.25rem] border border-purple-100 bg-purple-50/70 p-4">
      <p className="text-[13px] font-black text-slate-900">{t('nav.account')}</p>
      <p className="mt-0.5 text-[11.5px] font-medium leading-relaxed text-slate-500">
        Sign in to see your orders, wishlist and saved addresses.
      </p>
      <div className="mt-3 flex gap-2">
        <Link
          href={`/login?next=${next}`}
          onClick={onNavigate}
          className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-purple-600 text-[12.5px] font-bold text-white active:bg-purple-700"
        >
          <LogIn className="h-4 w-4 rtl:rotate-180" />
          {t('auth.signIn')}
        </Link>
        <Link
          href="/register"
          onClick={onNavigate}
          className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-white text-[12.5px] font-bold text-purple-700 active:bg-purple-50"
        >
          <UserPlus className="h-4 w-4" />
          {t('auth.signUp')}
        </Link>
      </div>
    </div>
  );
}

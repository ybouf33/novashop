'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { USER_ITEMS } from '@/components/layout/Sidebar';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

/**
 * Account sub-navigation for phones and small tablets. The desktop `Sidebar`
 * already lists these destinations but is `hidden lg:flex`, so without this the
 * account section has no lateral navigation below `lg`. Reuses `USER_ITEMS` so
 * the two never drift apart.
 */
export function AccountTabs() {
  const pathname = usePathname() ?? '';
  const t = useT();

  return (
    <nav
      aria-label="Account sections"
      className="-mx-4 mb-5 flex gap-2 overflow-x-auto no-scrollbar px-4 lg:hidden"
    >
      {USER_ITEMS.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              isActive
                ? 'border-purple-600 bg-purple-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 active:bg-slate-50'
            )}
          >
            <item.icon className="h-4 w-4" />
            <span className="whitespace-nowrap">{t(item.key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

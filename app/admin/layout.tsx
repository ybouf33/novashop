'use client';

import { useLocale } from '@/context/LocaleContext';
import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * Mounts `AdminAuthProvider` here rather than in the root layout so the admin
 * session never exists on public pages, and guards every admin route behind it.
 *
 * `/admin/login` is special-cased: it needs the provider (to call `signIn`) but
 * must render without the shell or the guard would trap it in a redirect loop.
 */

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/layout/AdminShell';
import { AdminAuthProvider, useAdminAuth } from '@/context/AdminAuthContext';

const LOGIN_PATH = '/admin/login';
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/setup-account'];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthProvider>
      <AdminGuard>{children}</AdminGuard>
    </AdminAuthProvider>
  );
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const at = useAdminTranslation();
  const { locale, setLocale } = useLocale();
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const { user, isLoading } = useAdminAuth();

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
  }, []);

  const isPublicRoute = PUBLIC_ADMIN_PATHS.includes(pathname);
  const isLoginRoute = pathname === LOGIN_PATH;

  useEffect(() => {
    if (isLoading) return;
    if (!user && !isPublicRoute) {
      // `next` brings you back to the page you actually asked for.
      router.replace(`${LOGIN_PATH}?next=${encodeURIComponent(pathname)}`);
    }
    if (user && isLoginRoute) {
      router.replace('/admin');
    }
  }, [user, isLoading, isLoginRoute, isPublicRoute, pathname, router]);

  if (isPublicRoute) {
    return <><div className="fixed end-4 top-4 z-50"><select aria-label="Admin language / لغة لوحة الإدارة" value={locale} onChange={e => setLocale(e.target.value)} className="rounded-lg border border-slate-200 bg-white p-2"><option value="en">English</option><option value="ar">العربية</option></select></div>{children}</>;
  }

  // Reading the stored session is a client effect, so there is always one frame
  // with no user. Showing a spinner beats flashing the panel or the login form.
  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
          <p className="text-[12.5px] font-bold text-slate-400">
            {isLoading ? at("Checking your session…") : at("Redirecting to sign in…")}
          </p>
        </div>
      </div>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}

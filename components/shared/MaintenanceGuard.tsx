'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Hammer, ShoppingBag } from 'lucide-react';
import { useStoreSettings } from '@/context/StoreSettingsContext';

export function MaintenanceGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const isAdmin = pathname.startsWith('/admin') || pathname.startsWith('/api/admin');
  const { settings } = useStoreSettings();

  if (!isAdmin && settings.maintenance) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 px-4 text-center">
        <div className="w-20 h-20 bg-purple-100 text-purple-600 rounded-3xl flex items-center justify-center mb-6">
          <Hammer className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-black text-slate-900 mb-2">{settings.storeName}</h1>
        <p className="text-lg font-bold text-purple-600 mb-4">Under Maintenance</p>
        <p className="text-slate-500 max-w-md mx-auto mb-8 font-medium">
          We&apos;re currently performing some scheduled maintenance to improve your shopping experience.
          We&apos;ll be back online shortly. Thank you for your patience!
        </p>
        <div className="flex items-center gap-2 text-slate-400 font-bold text-sm">
          <ShoppingBag className="w-4 h-4" />
          <span>{settings.tagline}</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

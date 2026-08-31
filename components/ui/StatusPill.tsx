import React from 'react';
import type { StatusTone } from '@/lib/orders';
import { cn } from '@/lib/utils';

/**
 * Storefront status pill. `lib/orders.ts` only assigns a semantic tone, so the
 * tone-to-palette mapping lives here — the admin panel maps the same tones to
 * its own darker palette.
 */
const TONE_CLASSES: Record<StatusTone, string> = {
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  sky: 'bg-sky-50 text-sky-700 ring-sky-100',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  rose: 'bg-rose-50 text-rose-700 ring-rose-100',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  purple: 'bg-purple-50 text-purple-700 ring-purple-100',
};

interface StatusPillProps {
  label: string;
  tone: StatusTone;
  className?: string;
}

export function StatusPill({ label, tone, className }: StatusPillProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ring-1 ring-inset',
        TONE_CLASSES[tone],
        className
      )}
    >
      {label}
    </span>
  );
}

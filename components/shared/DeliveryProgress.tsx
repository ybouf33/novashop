'use client';

import { useCallback, useRef } from 'react';
import { useLocale } from '@/context/LocaleContext';
import { ameexLabel, ameexDescription } from '@/lib/ameex/localize';
import { AlertCircle, Check, Clock3, Package, Truck } from 'lucide-react';
import { StatusPill } from '@/components/ui/StatusPill';
import { OrderItemsFloating, usePeekPosition } from '@/components/shared/OrderItemsFloating';
import { DELIVERY_STEPS, type DeliveryTracking } from '@/lib/ameex/tracking';
import type { Order } from '@/lib/orders';
import { cn } from '@/lib/utils';

export function DeliveryProgress({ tracking, compact = false, order }: { tracking: DeliveryTracking; compact?: boolean; order?: Order }) {
  const { t, locale } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  const getSection = useCallback(() => (order ? sectionRef.current : null), [order]);
  const peek = usePeekPosition(getSection);
  const label = ameexLabel(t, tracking.status, tracking.label);
  const stepCodes = ['NEW_PARCEL', 'PICKED_UP', 'SENT', 'DISTRIBUTION', 'DELIVERED'];
  const dateLabel = (time: number) => new Date(time).toLocaleString(locale, { timeZone: 'Africa/Casablanca', dateStyle: 'medium', timeStyle: 'short' });
  const current = tracking.stage;
  return <>
    <section
      ref={sectionRef}
      className={cn('overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow', order && 'cursor-help hover:shadow-md')}
    >
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
      <div className="flex items-start gap-3"><span className="rounded-xl bg-purple-50 p-2.5 text-purple-600"><Truck size={22} /></span><div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{t('ameex.delivery')}{tracking.sandbox ? ` · ${t('ameex.sandbox')}` : ''}</p><h3 className="mt-1 text-lg font-black text-slate-900">{label}</h3><p className="mt-1 font-mono text-xs text-slate-500">{tracking.code}</p></div></div>
      <StatusPill label={tracking.stale ? t('ameex.updateUnavailable') : label} tone={tracking.stale ? 'amber' : tracking.tone} />
    </div>
    <div className="p-4 sm:p-5">
      <p className="text-sm leading-relaxed text-slate-600">{ameexDescription(t, tracking.status)}</p>
      {tracking.stale && <p role="status" className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800"><AlertCircle size={16} className="shrink-0" />{tracking.events.length ? t('ameex.saved') : ameexDescription(t, 'UNAVAILABLE')}</p>}
      {current !== null && <ol aria-label={t('ameex.progress')} className="my-6 grid grid-cols-5 gap-1 sm:gap-3">{DELIVERY_STEPS.map((step, index) => <li key={step} aria-current={index === current ? 'step' : undefined} className="relative text-center"><div className={cn('mb-2 h-1 rounded-full', index <= current ? 'bg-purple-600' : 'bg-slate-100')} /><span className={cn('mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full', index < current || current === 4 ? 'bg-purple-600 text-white' : index === current ? 'bg-purple-100 text-purple-700 ring-2 ring-purple-500' : 'bg-slate-100 text-slate-400')}>{index < current || current === 4 ? <Check size={15} /> : index === current ? <Package size={15} /> : <span className="text-xs">{index + 1}</span>}</span><span className={cn('block text-[10px] font-semibold sm:text-xs', index <= current ? 'text-slate-800' : 'text-slate-400')}>{ameexLabel(t, stepCodes[index], step)}</span></li>)}</ol>}
      {tracking.checkedAt && <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><Clock3 size={13} />{t('ameex.checked', { date: dateLabel(Date.parse(tracking.checkedAt)) })}</p>}
      {!compact && tracking.events.length > 0 && <div className="mt-5 border-t border-slate-100 pt-5"><h4 className="mb-4 text-sm font-bold text-slate-900">{t('tracker.shipmentHistory')} <span className="font-normal text-slate-400">· {t('ameex.newest')}</span></h4><ol className="space-y-0">{tracking.events.map((event, index) => <li key={`${event.time}-${event.status}-${index}`} className="relative flex gap-3 pb-5 last:pb-0"><div className="relative flex w-5 shrink-0 justify-center">{index < tracking.events.length - 1 && <span className="absolute bottom-0 top-4 w-px bg-slate-200" />}<span className={cn('relative mt-1 h-3 w-3 rounded-full ring-4 ring-white', index === 0 ? 'bg-purple-600' : 'bg-slate-300')} /></div><div className="min-w-0"><p className="text-sm font-bold text-slate-800">{ameexLabel(t, event.status, event.label)}{index === 0 && <span className="ms-2 rounded-md bg-purple-50 px-1.5 py-0.5 text-[10px] text-purple-600">{t('ameex.latest')}</span>}</p>{event.detail && <p className="mt-1 text-xs text-amber-700">{ameexLabel(t, event.substatus, event.detail)}</p>}{event.comment && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{event.comment}</p>}<p className="mt-1 text-xs text-slate-400">{event.time ? dateLabel(event.time) : event.date || t('ameex.noDate')}</p></div></li>)}</ol></div>}
    </div>
  </section>
    {peek && order && (
      <OrderItemsFloating
        order={order}
        peek={peek}
        labels={{
          subtotal: t('bag.subtotal'),
          shipping: t('bag.shipping'),
          discount: t('bag.discount'),
          tax: t('bag.tax'),
          total: t('bag.total'),
          qty: qty => t('order.qty', { qty }),
        }}
      />
    )}
  </>;
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useT } from '@/context/LocaleContext';
import { cn } from '@/lib/utils';

type GalleryProps = {
  images: string[];
  title: string;
  discount?: string | null;
  active: number;
  onChange: (index: number) => void;
};

export function ProductGallery({ images, title, discount, active, onChange }: GalleryProps) {
  const t = useT();
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedThumbnail = useRef<HTMLButtonElement>(null);
  const index = Math.min(Math.max(active, 0), Math.max(images.length - 1, 0));
  const step = (delta: number) => onChange((index + delta + images.length) % images.length);

  useEffect(() => {
    const thumbnail = selectedThumbnail.current;
    const rail = thumbnail?.parentElement;
    if (thumbnail && rail) {
      const selected = thumbnail.getBoundingClientRect();
      const viewport = rail.getBoundingClientRect();
      if (selected.left < viewport.left) rail.scrollBy({ left: selected.left - viewport.left - 4 });
      else if (selected.right > viewport.right) rail.scrollBy({ left: selected.right - viewport.right + 4 });
    }
  }, [index]);

  useEffect(() => {
    if (!expanded) return;
    const modal = dialog.current;
    const previousOverflow = document.body.style.overflow;
    modal?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      modal?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [expanded]);

  if (!images.length) return null;

  const arrows = (large = false) => images.length > 1 && <>
    <button type="button" onClick={() => step(-1)} aria-label={t('product.prevImage')} className={cn('absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full shadow-md focus-visible:outline-2 focus-visible:outline-purple-500', large ? 'bg-white/15 text-white hover:bg-white/25 sm:left-5' : 'bg-white/90 text-slate-700 hover:bg-white')}><ChevronLeft size={22} /></button>
    <button type="button" onClick={() => step(1)} aria-label={t('product.nextImage')} className={cn('absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full shadow-md focus-visible:outline-2 focus-visible:outline-purple-500', large ? 'bg-white/15 text-white hover:bg-white/25 sm:right-5' : 'bg-white/90 text-slate-700 hover:bg-white')}><ChevronRight size={22} /></button>
  </>;

  return <div className="w-full min-w-0 max-w-full">
    <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 sm:rounded-3xl">
      <button type="button" onClick={() => setExpanded(true)} aria-label={t('product.expandImage')} className="relative block aspect-square w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-purple-600">
        <Image unoptimized src={images[index]} alt={title} width={900} height={900} priority className="h-full w-full select-none object-contain p-3 sm:p-5" />
        <span className="absolute bottom-3 end-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm"><Expand size={20} /></span>
      </button>
      {discount && <span className="pointer-events-none absolute start-3 top-3 rounded-full bg-pink-500 px-3 py-1 text-[11px] font-black text-white">{discount}</span>}
      {arrows()}
      {images.length > 1 && <span dir="ltr" className="pointer-events-none absolute bottom-3 start-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-600">{index + 1} / {images.length}</span>}
    </div>
    <p className="mt-2 text-center text-xs text-slate-500">{t('product.expandHint')}</p>
    {images.length > 1 && <div className="mt-2 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain px-1 py-2 sm:gap-3" aria-label={t('product.imageGallery')}>
      {images.map((src, itemIndex) => <button key={`${src}-${itemIndex}`} ref={itemIndex === index ? selectedThumbnail : undefined} type="button" onClick={() => onChange(itemIndex)} aria-label={t('product.viewImage', { number: itemIndex + 1 })} aria-pressed={itemIndex === index} className={cn('h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-50 ring-2 ring-offset-2 sm:h-20 sm:w-20', itemIndex === index ? 'ring-purple-600' : 'ring-transparent hover:ring-slate-200')}><Image unoptimized src={src} alt="" width={80} height={80} className="h-full w-full object-contain p-1" /></button>)}
    </div>}
    <dialog ref={dialog} aria-label={t('product.imageGallery')} onClose={() => setExpanded(false)} onCancel={() => setExpanded(false)} onClick={event => { if (event.target === event.currentTarget) setExpanded(false); }} onKeyDown={event => {
      if (images.length < 2) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); step(event.key === 'ArrowLeft' ? -1 : 1); }
    }} className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none border-0 bg-slate-950/95 p-0 text-white backdrop:bg-black/80">
      {expanded && <>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]"><p className="min-w-0 truncate text-sm font-semibold">{title}</p><button autoFocus type="button" onClick={() => setExpanded(false)} aria-label={t('product.closeImage')} className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"><X size={24} /></button></div>
        <div className="pointer-events-none flex h-full w-full items-center justify-center px-3 pb-20 pt-20 sm:px-20"><Image unoptimized src={images[index]} alt={title} width={1800} height={1800} className="pointer-events-auto h-full w-full object-contain" /></div>
        {arrows(true)}
        <p aria-live="polite" dir="ltr" className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-sm tabular-nums">{index + 1} / {images.length}</p>
      </>}
    </dialog>
  </div>;
}

'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import type { StoreSection } from '@/lib/store-content';
export function StoreSections({ bare = false }: { bare?: boolean }) {
  const { locale } = useLocale();
  const [sections, setSections] = useState<StoreSection[]>([]);
  useEffect(() => { let live = true; fetch('/api/home-sections', { cache: 'no-store' }).then(res => res.ok ? res.json() : null).then(data => { if (live && data?.sections) setSections(data.sections); }).catch(() => {}); return () => { live = false; }; }, []);
  return <>{sections.map(section => {
    const translated = section.content[locale as keyof typeof section.content] || section.content.en;
    const content = { title: translated.title || section.content.en.title, body: translated.body || section.content.en.body, button: translated.button || section.content.en.button };
    return <section key={section.id} className={`my-10 ${bare ? '' : 'mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8'}`}>
      <div className="grid overflow-hidden rounded-3xl border border-purple-100 bg-gradient-to-br from-slate-950 via-slate-900 to-purple-950 text-white md:grid-cols-2">
        <div className="flex flex-col items-start justify-center p-7 sm:p-10 lg:p-14"><Gamepad2 className="mb-5 h-9 w-9 text-purple-300" /><h2 className="text-2xl font-black leading-tight sm:text-4xl">{content.title}</h2><p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-300 sm:text-base">{content.body}</p>{content.button && section.href && <Link href={section.href} className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-900 hover:bg-purple-100">{content.button}<ArrowUpRight size={17} className="rtl:-scale-x-100" /></Link>}</div>
        {section.image ? <img src={section.image} alt={content.title} className="h-full min-h-64 max-h-[520px] w-full object-cover" /> : <div aria-hidden="true" className="hidden min-h-72 items-center justify-center bg-purple-500/10 md:flex"><Gamepad2 className="h-44 w-44 text-purple-300/50" strokeWidth={1} /></div>}
      </div>
    </section>;
  })}</>;
}

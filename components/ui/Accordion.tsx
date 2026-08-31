'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AccordionItem {
  question: string;
  answer: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  /** Index of the row open on first render, or `null` for all collapsed. */
  defaultOpen?: number | null;
}

/**
 * Single-open accordion used by the help, shipping and returns pages. Rendered
 * as real buttons with `aria-expanded` so it stays keyboard- and screen-reader
 * accessible; the panel is unmounted when closed to keep long FAQ pages light.
 */
export function Accordion({ items, defaultOpen = null }: AccordionProps) {
  const [open, setOpen] = useState<number | null>(defaultOpen);

  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-100 bg-white">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <div key={item.question}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : index)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-slate-50/70 sm:px-5"
            >
              <span
                className={cn(
                  'text-[13.5px] font-bold leading-snug',
                  isOpen ? 'text-purple-600' : 'text-slate-900'
                )}
              >
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
                  isOpen && 'rotate-180 text-purple-600'
                )}
              />
            </button>
            {isOpen && (
              <div className="animate-in fade-in slide-in-from-top-1 duration-200 px-4 pb-4 sm:px-5">
                <div className="text-[13px] font-medium leading-relaxed text-slate-500">
                  {item.answer}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

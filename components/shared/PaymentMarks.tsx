'use client';

/**
 * The row of accepted-payment marks.
 *
 * Hand-drawn rather than image assets: no logo files ship with the project, and
 * this keeps the row crisp at any size. Extracted from `Footer` so the cart rail
 * can show the same marks without a second copy drifting out of sync.
 */

import React from 'react';
import { cn } from '@/lib/utils';

interface PaymentMarksProps {
  className?: string;
  /** `sm` is the compact set used inside the cart rail. */
  size?: 'sm' | 'md';
}

export function PaymentMarks({ className, size = 'md' }: PaymentMarksProps) {
  const small = size === 'sm';

  return (
    <div
      className={cn('flex items-center', small ? 'gap-2.5' : 'gap-4', className)}
      aria-label="Accepted payment methods"
    >
      {/* VISA */}
      <span
        className={cn(
          'font-black text-blue-700 italic tracking-tighter',
          small ? 'text-[11px]' : 'text-sm'
        )}
      >
        VISA
      </span>

      {/* Mastercard */}
      <span className="flex items-center -space-x-1.5" title="Mastercard">
        <span className={cn('rounded-full bg-red-500', small ? 'h-3 w-3' : 'h-3.5 w-3.5')} />
        <span
          className={cn('rounded-full bg-amber-400 opacity-90', small ? 'h-3 w-3' : 'h-3.5 w-3.5')}
        />
      </span>

      {/* PayPal */}
      <span
        className={cn(
          'font-extrabold text-blue-600 italic tracking-tight',
          small ? 'text-[10px]' : 'text-xs'
        )}
      >
        <span className="text-blue-800">Pay</span>Pal
      </span>

      {/* Amex — dropped from the compact set, which has less room. */}
      {!small && (
        <span className="flex h-3.5 w-5 items-center justify-center rounded-xs bg-sky-600 text-[7px] font-bold tracking-tighter text-white">
          AMEX
        </span>
      )}

      {/* Apple Pay */}
      <span
        className={cn(
          'flex items-center gap-0.5 font-bold text-slate-800',
          small ? 'text-[10px]' : 'text-xs'
        )}
      >
        <svg className={cn('fill-current', small ? 'h-3 w-3' : 'h-3.5 w-3.5')} viewBox="0 0 24 24">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.13c.64-.78 1.08-1.85.96-2.93-.93.04-2.07.62-2.74 1.4-.6.7-1.12 1.81-.98 2.87 1.05.08 2.12-.56 2.76-1.34z" />
        </svg>
        <span>Pay</span>
      </span>

      {/* Google Pay */}
      <span className={cn('flex items-center gap-0.5 font-bold', small ? 'text-[10px]' : 'text-xs')}>
        <span className="text-blue-500">G</span>
        <span className="text-slate-700">Pay</span>
      </span>
    </div>
  );
}

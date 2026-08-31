'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateCardProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
  onAction?: () => void;
}

export function EmptyStateCard({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  secondaryActionLabel,
  secondaryActionHref,
  onAction,
}: EmptyStateCardProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-white rounded-xl border border-stone-200 border-dashed max-w-lg mx-auto my-8">
      {icon && (
        <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-500 mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-stone-900 mb-1">{title}</h3>
      <p className="text-sm text-stone-500 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actionHref && actionLabel ? (
            <Link
              href={actionHref}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800 transition-colors shadow-sm"
            >
              {actionLabel}
            </Link>
          ) : actionLabel && onAction ? (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800 transition-colors shadow-sm"
            >
              {actionLabel}
            </button>
          ) : null}

          {secondaryActionHref && secondaryActionLabel && (
            <Link
              href={secondaryActionHref}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-stone-700 bg-stone-100 rounded-lg hover:bg-stone-200 transition-colors"
            >
              {secondaryActionLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

interface WireframePlaceholderProps {
  label: string;
  description?: string;
  heightClass?: string;
  className?: string;
}

export function WireframePlaceholder({
  label,
  description,
  heightClass = 'h-48',
  className = '',
}: WireframePlaceholderProps) {
  return (
    <div
      className={`w-full rounded-xl border-2 border-dashed border-stone-200 bg-stone-50/50 flex flex-col items-center justify-center p-6 text-center ${heightClass} ${className}`}
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-stone-400 bg-white px-3 py-1 rounded-md border border-stone-200">
        {label}
      </span>
      {description && (
        <p className="text-xs text-stone-400 mt-2 max-w-md">{description}</p>
      )}
    </div>
  );
}

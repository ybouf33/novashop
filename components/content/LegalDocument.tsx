'use client';

import React from 'react';
import Link from 'next/link';
import { FileText, Mail, ShieldCheck } from 'lucide-react';
import { ContentPage, LegalBody, type ContentSection } from '@/components/ui/ContentPage';
import {
  PRIVACY_CLAUSES,
  PRIVACY_UPDATED,
  TERMS_CLAUSES,
  TERMS_UPDATED,
} from '@/lib/content';

type LegalKind = 'privacy' | 'terms';

const DOCS = {
  privacy: {
    title: 'Privacy policy',
    subtitle:
      'What we collect, why we collect it, who sees it, and how to get it back or have it deleted — in plain language, no defined-terms glossary.',
    icon: ShieldCheck,
    breadcrumb: 'Privacy Policy',
    updatedAt: PRIVACY_UPDATED,
    clauses: PRIVACY_CLAUSES,
    contact: 'privacy@novashop.example',
    summary: [
      'We never sell your personal data.',
      'Analytics and ad tags can be switched off from the cookie banner.',
      'You can export or delete your account data from Account → Settings.',
    ],
    other: { href: '/terms', label: 'Terms of Service' },
  },
  terms: {
    title: 'Terms of service',
    subtitle:
      'The agreement between you and VegasTech when you browse, order or post a review. Written to be read, not to hide behind.',
    icon: FileText,
    breadcrumb: 'Terms of Service',
    updatedAt: TERMS_UPDATED,
    clauses: TERMS_CLAUSES,
    contact: 'legal@novashop.example',
    summary: [
      'A contract forms when we email your dispatch confirmation, not at checkout.',
      'You have 30 days to change your mind on most items.',
      'Nothing here limits your statutory consumer rights.',
    ],
    other: { href: '/privacy', label: 'Privacy Policy' },
  },
} satisfies Record<LegalKind, unknown>;

/**
 * Both legal pages share this shell. `ContentPage` is a client component and
 * `icon` is a component reference, so the lookup lives here rather than in the
 * server page — function props cannot cross the server/client boundary.
 */
export function LegalDocument({ kind }: { kind: LegalKind }) {
  const doc = DOCS[kind];

  const sections: ContentSection[] = doc.clauses.map((clause, index) => ({
    id: `clause-${index + 1}`,
    label: clause.heading,
  }));

  return (
    <ContentPage
      title={doc.title}
      subtitle={doc.subtitle}
      eyebrow="Legal"
      icon={doc.icon}
      breadcrumb={doc.breadcrumb}
      updatedAt={doc.updatedAt}
      sections={sections}
      width="prose"
      hero={
        <div className="rounded-2xl bg-white/12 p-4 backdrop-blur-sm">
          <p className="text-[11px] font-black uppercase tracking-wider text-purple-100">
            The short version
          </p>
          <ul className="mt-2.5 space-y-2">
            {doc.summary.map((point) => (
              <li
                key={point}
                className="flex gap-2.5 text-[12.5px] font-medium leading-relaxed text-white"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white/70" />
                {point}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] font-medium leading-relaxed text-purple-200">
            This summary is for orientation only — the numbered clauses below are
            what actually applies.
          </p>
        </div>
      }
    >
      <LegalBody clauses={doc.clauses} />

      <div className="mt-11 space-y-3 border-t border-slate-100 pt-7">
        <div className="flex flex-col gap-3 rounded-3xl bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-purple-600" />
            <div>
              <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                Questions about this document?
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-500">
                Write to{' '}
                <a
                  href={`mailto:${doc.contact}`}
                  className="font-bold text-purple-600 hover:text-purple-700"
                >
                  {doc.contact}
                </a>{' '}
                and a person — not a template — will answer.
              </p>
            </div>
          </div>
          <Link
            href="/contact"
            className="flex min-h-11 items-center justify-center rounded-xl bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
          >
            Contact us
          </Link>
        </div>

        <p className="text-[12px] font-medium text-slate-400">
          You may also want to read our{' '}
          <Link
            href={doc.other.href}
            className="font-bold text-purple-600 hover:text-purple-700"
          >
            {doc.other.label}
          </Link>
          , our{' '}
          <Link href="/returns" className="font-bold text-purple-600 hover:text-purple-700">
            returns policy
          </Link>{' '}
          or the{' '}
          <Link href="/help" className="font-bold text-purple-600 hover:text-purple-700">
            help center
          </Link>
          .
        </p>
      </div>
    </ContentPage>
  );
}

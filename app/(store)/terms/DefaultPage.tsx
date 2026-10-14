import type { Metadata } from 'next';
import { LegalDocument } from '@/components/content/LegalDocument';
import { TERMS_UPDATED } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Terms of Service — VegasTech',
  description: `The agreement between you and VegasTech: orders, prices, delivery, returns, reviews and liability. Last updated ${TERMS_UPDATED}.`,
};

export default function TermsPage() {
  return <LegalDocument kind="terms" />;
}

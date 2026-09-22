import type { Metadata } from 'next';
import { LegalDocument } from '@/components/content/LegalDocument';
import { PRIVACY_UPDATED } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Privacy Policy — VegasTech',
  description: `What VegasTech collects, why, who we share it with and how to export or delete it. Last updated ${PRIVACY_UPDATED}.`,
};

export default function PrivacyPage() {
  return <LegalDocument kind="privacy" />;
}

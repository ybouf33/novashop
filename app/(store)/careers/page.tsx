import type { Metadata } from 'next';
import { CareersView } from '@/components/content/CareersView';

export const metadata: Metadata = {
  title: 'Careers — NovaShop',
  description:
    'Open roles at NovaShop across engineering, design, operations, marketing and support, plus how our hiring process actually works.',
};

export default function CareersPage() {
  return <CareersView />;
}

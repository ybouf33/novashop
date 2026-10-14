import type { Metadata } from 'next';
import { CareersView } from '@/components/content/CareersView';

export const metadata: Metadata = {
  title: 'Careers — VegasTech',
  description:
    'Open roles at VegasTech across engineering, design, operations, marketing and support, plus how our hiring process actually works.',
};

export default function CareersPage() {
  return <CareersView />;
}

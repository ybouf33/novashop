import type { Metadata } from 'next';
import { BlogIndex } from '@/components/content/BlogIndex';

export const metadata: Metadata = {
  title: 'Blog — VegasTech',
  description:
    'Buying guides, product notes and behind-the-scenes stories from the VegasTech team. No sponsored posts.',
};

export default function BlogPage() {
  return <BlogIndex />;
}

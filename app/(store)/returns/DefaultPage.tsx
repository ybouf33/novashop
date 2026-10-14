import type { Metadata } from 'next';
import { ReturnsPolicy } from '@/components/content/ReturnsPolicy';

export const metadata: Metadata = {
  title: 'Returns & Refunds — VegasTech',
  description:
    'VegasTech returns policy: 30 days to change your mind, free domestic return shipping, what we can accept back, and how long refunds take.',
};

export default function ReturnsPage() {
  return <ReturnsPolicy />;
}

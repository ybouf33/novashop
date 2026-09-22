import type { Metadata } from 'next';
import { VerifyEmailView } from '@/components/auth/VerifyEmailView';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Verify Your Email — VegasTech',
  description: 'Confirm your email address to activate your account.',
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailView />
    </Suspense>
  );
}

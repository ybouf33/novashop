import type { Metadata } from 'next';
import { ResetPasswordView } from '@/components/auth/ResetPasswordView';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Set New Password — VegasTech',
  description: 'Enter a new password for your VegasTech account.',
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordView />
    </Suspense>
  );
}

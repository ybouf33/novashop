import type { Metadata } from 'next';
import { ResetPasswordView } from '@/components/auth/ResetPasswordView';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Set New Password — NovaShop',
  description: 'Enter a new password for your NovaShop account.',
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordView />
    </Suspense>
  );
}

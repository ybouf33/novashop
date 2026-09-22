import type { Metadata } from 'next';
import { AdminSetupAccountView } from '@/components/admin/auth/AdminSetupAccountView';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Setup Staff Account — VegasTech',
  robots: { index: false, follow: false },
};

export default function AdminSetupAccountPage() {
  return (
    <Suspense fallback={null}>
      <AdminSetupAccountView />
    </Suspense>
  );
}

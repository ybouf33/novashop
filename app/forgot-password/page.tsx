import type { Metadata } from 'next';
import { ForgotPasswordView } from '@/components/auth/ForgotPasswordView';

export const metadata: Metadata = {
  title: 'Reset Password — VegasTech',
  description: 'Request a link to set a new password on your VegasTech account.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}

import { NextResponse } from 'next/server';
import { listCustomers, savePasswordResetToken, getStoreSettings } from '@/lib/db/queries';
import { newSessionToken } from '@/lib/db/password';
import { sendEmail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
  }

  const email = String(body.email ?? '').trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ ok: false, error: 'Enter your email.', field: 'email' }, { status: 400 });
  }

  // 1. Check if user exists
  const customer = listCustomers().find((c) => c.email === email);

  // 2. If user exists, generate token and send email
  if (customer) {
    const token = newSessionToken();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes

    savePasswordResetToken(email, token, expiresAt);

    const settings = getStoreSettings();
    const baseUrl = settings?.baseUrl || process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
    const resetUrl = `${baseUrl}/reset-password?token=${token}`;

    try {
      await sendEmail({
            purpose: 'auth',
        to: email,
        subject: 'Reset your VegasTech password',
        body: `You requested a password reset for your VegasTech account.\n\nClick the link below to set a new password. This link will expire in 30 minutes.\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #334155;">
            <h2 style="color: #7c3aed; margin-top: 0;">Reset your password</h2>
            <p>You requested a password reset for your VegasTech account.</p>
            <p>Click the button below to set a new password. This link will expire in 30 minutes.</p>
            <div style="margin: 30px 0;">
              <a href="${resetUrl}" style="background-color: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">Reset Password</a>
            </div>
            <p style="font-size: 14px; color: #64748b;">If the button above doesn't work, copy and paste this link into your browser:</p>
            <p style="font-size: 14px; word-break: break-all;"><a href="${resetUrl}">${resetUrl}</a></p>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
            <p style="font-size: 12px; color: #94a3b8;">If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      });
    } catch (err) {
      console.error('Failed to send reset email:', err);
      // We still return OK to the user to avoid leaking account existence,
      // but in a real app you might want to log this or handle it differently.
    }
  }

  // Always acknowledge without confirming the account exists.
  return NextResponse.json({ ok: true });
}

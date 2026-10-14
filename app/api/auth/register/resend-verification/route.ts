import { NextResponse } from 'next/server';
import { listCustomers, saveCustomerVerificationToken, getStoreSettings } from '@/lib/db/queries';
import { sendEmail } from '@/lib/mail';
import { randomBytes } from 'node:crypto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ ok: false, error: 'Email is required.' }, { status: 400 });
    }

    const customer = listCustomers().find((c) => c.email === email.trim().toLowerCase());
    if (!customer) {
      // For security, don't reveal if account doesn't exist
      return NextResponse.json({ ok: true });
    }

    if (customer.isVerified) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    saveCustomerVerificationToken({ email, token, expiresAt });

    const settings = getStoreSettings();
    const baseUrl = settings?.baseUrl || process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
    const verifyUrl = `${baseUrl}/verify-email?token=${token}`;

    await sendEmail({
            purpose: 'auth',
      to: email,
      subject: 'Verify your VegasTech account',
      body: `Hi ${customer.name},\n\nPlease click the link below to verify your email address and activate your account:\n\n${verifyUrl}\n\nThis link will expire in 24 hours.`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #334155;">
          <h2 style="color: #7c3aed; margin-top: 0;">Verify your account</h2>
          <p>Hi ${customer.name},</p>
          <p>Please click the button below to verify your email address and activate your account:</p>
          <div style="margin: 30px 0;">
            <a href="${verifyUrl}" style="background-color: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">Verify Email Address</a>
          </div>
          <p style="font-size: 14px; word-break: break-all;"><a href="${verifyUrl}">${verifyUrl}</a></p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="font-size: 12px; color: #94a3b8;">If you did not request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: 'Server error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { registerCustomer, saveCustomerVerificationToken, getStoreSettings } from '@/lib/db/queries';
import { sendEmail } from '@/lib/mail';
import { randomBytes } from 'node:crypto';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  let body: {
    name?: string;
    email?: string;
    password?: string;
    phone?: string;
    avatar?: string;
    address?: {
      address: string;
      city: string;
      country?: string;
      zip?: string;
      label?: string;
    };
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Body must be JSON.' }, { status: 400 });
  }

  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');
  const phone = String(body.phone ?? '').trim();
  const avatar = String(body.avatar ?? '').trim();
  const address = body.address;

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: 'Enter your full name.', field: 'name' }, { status: 400 });
  }
  if (!EMAIL.test(email)) {
    return NextResponse.json({ ok: false, error: 'Enter a valid email address.', field: 'email' }, { status: 400 });
  }
  if (!phone || phone.length < 5) {
    return NextResponse.json(
      { ok: false, error: 'Phone number is required.', field: 'phone' },
      { status: 400 }
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Use at least 8 characters.', field: 'password' },
      { status: 400 }
    );
  }

  const result = registerCustomer(name, email, password, phone, avatar, address);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error, field: result.field }, { status: 409 });
  }

  const settings = getStoreSettings();

  // Generate verification token
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours

  saveCustomerVerificationToken({ email, token, expiresAt });

  const baseUrl = settings?.baseUrl || process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
  const verifyUrl = `${baseUrl}/verify-email?token=${token}`;

  try {
    await sendEmail({
      to: email,
      subject: 'Verify your VegasTech account',
      body: `Welcome to VegasTech, ${name}!\n\nPlease click the link below to verify your email address and activate your account:\n\n${verifyUrl}\n\nThis link will expire in 24 hours.`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #334155;">
          <h2 style="color: #7c3aed; margin-top: 0;">Welcome to VegasTech!</h2>
          <p>Hi ${name},</p>
          <p>Thanks for joining VegasTech. Please click the button below to verify your email address and activate your account:</p>
          <div style="margin: 30px 0;">
            <a href="${verifyUrl}" style="background-color: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">Verify Email Address</a>
          </div>
          <p style="font-size: 14px; color: #64748b;">If the button above doesn't work, copy and paste this link into your browser:</p>
          <p style="font-size: 14px; word-break: break-all;"><a href="${verifyUrl}">${verifyUrl}</a></p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="font-size: 12px; color: #94a3b8;">If you did not create an account, you can safely ignore this email.</p>
        </div>
      `,
    });
  } catch (err) {
    console.error('Failed to send verification email:', err);
    // Even if email fails, account is created (unverified). User might need to resend.
  }

  return NextResponse.json({ ok: true, needsVerification: true }, { status: 201 });
}

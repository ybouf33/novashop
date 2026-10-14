import { NextResponse } from 'next/server';
import { saveAdminInvitation, getAdminUserByEmail, getStoreSettings } from '@/lib/db/queries';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { sendEmail } from '@/lib/mail';
import { randomBytes } from 'node:crypto';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const sessionUser = await getAdminSessionUser();
    if (!sessionUser || sessionUser.role !== 'Owner') {
      return NextResponse.json({ ok: false, error: 'Forbidden: Only the Owner can invite team members.' }, { status: 403 });
    }

    const body = await request.json();
    const { email, role } = body;

    if (!email || !role) {
      return NextResponse.json({ ok: false, error: 'Email and role are required.' }, { status: 400 });
    }

    // Check if user already exists
    const existing = getAdminUserByEmail(email);
    if (existing) {
      return NextResponse.json({ ok: false, error: 'A user with this email already exists.' }, { status: 400 });
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours

    saveAdminInvitation({ email, token, role, expiresAt });

    const settings = getStoreSettings();
    const baseUrl = settings?.baseUrl || process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;
    const inviteUrl = `${baseUrl}/admin/setup-account?token=${token}`;

    let emailSent = false;
    let emailError = '';

    try {
      await sendEmail({
            purpose: 'auth',
        to: email,
        subject: `Invitation to join VegasTech Admin (${role})`,
        body: `You have been invited to join VegasTech Admin as ${role}.\n\nClick the link below to set up your account and password. This link will expire in 24 hours.\n\n${inviteUrl}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #334155; line-height: 1.6;">
            <div style="text-align: center; margin-bottom: 24px;">
              <h2 style="color: #7c3aed; margin: 0; font-size: 24px; font-weight: 800;">VegasTech Admin</h2>
              <p style="color: #64748b; margin-top: 4px; font-size: 14px;">Staff Invitation</p>
            </div>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; margin-bottom: 24px;">
              <p style="margin-top: 0; font-size: 15px;">Hello,</p>
              <p style="font-size: 15px;">You have been invited to join the VegasTech administration team as an <strong>${role}</strong>.</p>
              <p style="font-size: 15px;">Please click the button below to choose your password and complete your staff account setup:</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${inviteUrl}" style="background-color: #7c3aed; color: #ffffff; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25);">Set Up Staff Account</a>
              </div>
              <p style="font-size: 13px; color: #64748b; margin-bottom: 4px;">This invitation link will expire in <strong>24 hours</strong>.</p>
              <p style="font-size: 12px; color: #94a3b8; word-break: break-all; margin-top: 8px;">
                Direct link: <a href="${inviteUrl}" style="color: #7c3aed;">${inviteUrl}</a>
              </p>
            </div>
            <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
            <p style="font-size: 12px; color: #94a3b8; text-align: center;">If you did not expect this invitation, you can safely ignore this email.</p>
          </div>
        `,
      });
      emailSent = true;
    } catch (err: any) {
      console.warn('Failed to send invitation email via SMTP:', err?.message || err);
      emailError = err?.message || 'SMTP not configured or sending failed';
    }

    return NextResponse.json({
      ok: true,
      emailSent,
      inviteUrl,
      role,
      warning: emailSent ? undefined : `Invitation link generated! Email could not be sent (${emailError}). You can share the link manually.`,
    });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

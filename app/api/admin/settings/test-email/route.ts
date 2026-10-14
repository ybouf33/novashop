import { smtpErrorMessage } from '@/lib/smtp-connection';
import { isMailRole } from '@/lib/mail-roles';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { normalizeSubscriberEmail } from '@/lib/store-content';
import { NextResponse } from 'next/server';
import { sendEmail, verifyConnection } from '@/lib/mail';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const input = await request.json();
    if (input.purpose !== undefined && !isMailRole(input.purpose)) return NextResponse.json({ error: 'Invalid mailbox function.' }, { status: 400 });
    const purpose = input.purpose;
    let to: string;
    try { to = normalizeSubscriberEmail(input.to); } catch { return NextResponse.json({ error: 'Enter a valid recipient email.' }, { status: 400 }); }
    if (!to) return NextResponse.json({ error: 'Recipient email required' }, { status: 400 });

    console.log('--- SMTP TEST START ---');

    // Step 1: Verify Connection
    console.log('Step 1: Verifying SMTP connection...');
    await verifyConnection(purpose);
    console.log('SMTP Connection verified successfully.');

    // Step 2: Send Email
    console.log('Step 2: Sending test email to:', to);
    const info = await sendEmail({
      purpose,
      to,
      subject: 'VegasTech Test Email',
      body: 'If you are reading this, your SMTP settings are correct! 🎉',
    });

    console.log('--- SMTP TEST SUCCESS ---');
    return NextResponse.json({ ok: true, messageId: info.messageId, response: info.response });
  } catch (err: any) {
    console.error('--- SMTP TEST FAILED ---');
    console.error('Error Code:', err.code);
    console.error('Error Message:', err.message);
    if (err.stack) console.error('Stack:', err.stack);

    const message = smtpErrorMessage(err);

    return NextResponse.json({ error: message, detail: err.message, code: err.code }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { sendEmail, verifyConnection } from '@/lib/mail';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { to } = await request.json();
    if (!to) return NextResponse.json({ error: 'Recipient email required' }, { status: 400 });

    console.log('--- SMTP TEST START ---');

    // Step 1: Verify Connection
    console.log('Step 1: Verifying SMTP connection...');
    await verifyConnection();
    console.log('SMTP Connection verified successfully.');

    // Step 2: Send Email
    console.log('Step 2: Sending test email to:', to);
    const info = await sendEmail({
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

    let message = err.message || 'Failed to send test email.';
    if (err.code === 'ECONNREFUSED') message = 'Connection refused. Check host and port (Use 465 for SSL).';
    if (err.code === 'EAUTH') message = 'Authentication failed. Check user and password.';
    if (err.code === 'ETIMEDOUT') message = 'Connection timed out. Your VPS or firewall might be blocking the port.';

    return NextResponse.json({ error: message, detail: err.message, code: err.code }, { status: 500 });
  }
}

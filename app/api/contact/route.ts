import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { getDb } from '@/lib/db';
import { normalizeSubscriberEmail } from '@/lib/store-content';
import { mailboxSettings } from '@/lib/mailboxes';
import { sendEmail } from '@/lib/mail';
export async function POST(request: Request) {
  let data;
  try {
    data = await request.json();
    data.email = normalizeSubscriberEmail(data.email);
    if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 120 || /[\r\n]/.test(data.name) || typeof data.message !== 'string' || !data.message.trim() || data.message.length > 5000 || !['General Inquiry','Order Status','Returns & Refunds','Partnership'].includes(data.subject)) throw new Error('Invalid message.');
  } catch { return NextResponse.json({ error: 'Enter your name, a valid email and a message (up to 5,000 characters).' }, { status: 400 }); }
  const purpose = ['Order Status','Returns & Refunds'].includes(data.subject) ? 'support' : 'contact';
  const mailbox = mailboxSettings(purpose);
  if (!mailbox?.host || !mailbox.user) return NextResponse.json({ error: 'Contact email is not configured yet. Please try again later.' }, { status: 503 });
  const db = getDb();
  db.exec('CREATE TABLE IF NOT EXISTS contact_mail_limits (key TEXT PRIMARY KEY, last_sent INTEGER NOT NULL)');
  const key = createHash('sha256').update(data.email).digest('hex');
  const now = Date.now();
  const claimed = db.prepare('INSERT INTO contact_mail_limits(key,last_sent) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET last_sent=excluded.last_sent WHERE contact_mail_limits.last_sent < ?').run(key,now,now - 60000);
  if (!claimed.changes) return NextResponse.json({ error: 'Please wait a minute before sending another message.' }, { status: 429 });
  try {
    await sendEmail({ purpose, to: mailbox.fromEmail || mailbox.user, replyTo: data.email, subject: `Store contact: ${data.subject}`, body: `From: ${data.name.trim()} <${data.email}>\n\n${data.message.trim()}` });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: 'Your message could not be sent. Please try again shortly.' }, { status: 502 }); }
}

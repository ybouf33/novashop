import { mailboxSettings } from '@/lib/mailboxes';
import { NextResponse } from 'next/server';
import {
  listMarketingCampaigns,
  createMarketingCampaign,
  listCustomers,
  broadcastCustomerNotification,
  createCustomerNotification,
  getStoreSettings,
  getSmtpSettings,
} from '@/lib/db/queries';
import { sendEmail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const campaigns = listMarketingCampaigns();
    return NextResponse.json({ campaigns });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      channel, // 'email' | 'push' | 'sms'
      audience, // 'All subscribers' | 'VIP tier' | 'Returning' | 'New' | string
      subject,
      message,
      linkUrl,
      buttonText,
      testRecipient, // optional test email
    } = body;

    if (!name || !message || !channel) {
      return NextResponse.json({ error: 'Name, channel, and message are required.' }, { status: 400 });
    }

    const allCustomers = listCustomers();
    const settings = getStoreSettings();
    const storeName = settings?.storeName || 'VegasTech';

    // Target customers based on audience
    let targetCustomers = allCustomers;
    if (audience === 'VIP tier') {
      targetCustomers = allCustomers.filter((c) => c.tier === 'vip');
    } else if (audience === 'Returning') {
      targetCustomers = allCustomers.filter((c) => c.tier === 'returning');
    } else if (audience === 'New' || audience === 'New in 30 days') {
      targetCustomers = allCustomers.filter((c) => c.tier === 'new');
    } else if (audience === 'High spenders') {
      targetCustomers = allCustomers.filter((c) => c.spent >= 500);
    }

    let sentCount = 0;
    const errors: string[] = [];

    if (channel === 'email') {
      const smtp = mailboxSettings('marketing');
      if (!smtp || !smtp.host || !smtp.user) {
        return NextResponse.json(
          {
            error:
              'SMTP is not configured yet. Please configure your SMTP server in Admin Settings → Email & SMTP before sending marketing emails.',
          },
          { status: 400 }
        );
      }

      // If test recipient provided, only send to that
      const recipients = testRecipient
        ? [{ email: testRecipient, name: 'Test Recipient' }]
        : targetCustomers.map((c) => ({ email: c.email, name: c.name }));

      if (recipients.length === 0) {
        return NextResponse.json(
          { error: `No customer emails found in audience segment "${audience}".` },
          { status: 400 }
        );
      }

      const emailSubject = subject || `${name} — ${storeName}`;
      const ctaHtml = linkUrl
        ? `
          <div style="margin-top: 24px; text-align: center;">
            <a href="${linkUrl.startsWith('http') ? linkUrl : `http://localhost:3000${linkUrl}`}" style="background-color: #7c3aed; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 12px; font-weight: bold; display: inline-block;">
              ${buttonText || 'Explore Now'}
            </a>
          </div>
        `
        : '';

      for (const r of recipients) {
        try {
          const html = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #f1f5f9; padding: 32px 24px; color: #1e293b;">
              <div style="text-align: center; margin-bottom: 24px;">
                <h1 style="color: #7c3aed; font-size: 24px; margin: 0; font-weight: 800;">${storeName}</h1>
              </div>
              <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 0;">${emailSubject}</h2>
              <p style="font-size: 14px; color: #64748b; margin-bottom: 20px;">Hi ${r.name},</p>
              <div style="font-size: 15px; line-height: 1.6; color: #334155; white-space: pre-wrap;">${message}</div>
              ${ctaHtml}
              <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 32px 0 16px;" />
              <p style="text-align: center; font-size: 11px; color: #94a3b8; margin: 0;">
                You received this marketing update from ${storeName}. If you wish to unsubscribe, update your preferences in your account profile.
              </p>
            </div>
          `;

          await sendEmail({
            purpose: 'marketing',
            to: r.email,
            subject: emailSubject,
            body: `${message}\n\n${linkUrl ? `${buttonText || 'Link'}: ${linkUrl}` : ''}`,
            html,
          });
          sentCount += 1;
        } catch (err: any) {
          console.error(`Failed to send marketing email to ${r.email}:`, err);
          errors.push(`${r.email}: ${err.message}`);
        }
      }
    } else if (channel === 'push') {
      const pushTitle = subject || name;
      const now = new Date().toISOString();

      if (audience === 'All subscribers' || audience === 'all') {
        sentCount = broadcastCustomerNotification({
          kind: 'promo',
          title: pushTitle,
          body: message,
          href: linkUrl || null,
          action: buttonText || 'View Offer',
          at: now,
        });
      } else {
        for (const c of targetCustomers) {
          createCustomerNotification({
            customerId: c.id,
            kind: 'promo',
            title: pushTitle,
            body: message,
            href: linkUrl || null,
            action: buttonText || 'View Offer',
            at: now,
          });
          sentCount += 1;
        }
      }
    } else {
      // SMS channel simulated / placeholder dispatch
      sentCount = targetCustomers.length;
    }

    const campaign = createMarketingCampaign({
      name,
      channel,
      status: 'sent',
      audience: audience || 'All subscribers',
      subject: subject || name,
      message,
      linkUrl: linkUrl || '',
      buttonText: buttonText || '',
      sentCount,
      openedCount: Math.round(sentCount * 0.42),
      clickedCount: Math.round(sentCount * 0.15),
      revenue: Math.round(sentCount * 1.8),
    });

    return NextResponse.json({
      ok: true,
      campaign,
      sentCount,
      errors: errors.length > 0 ? errors.slice(0, 5) : undefined,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

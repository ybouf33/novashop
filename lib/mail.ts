import nodemailer from 'nodemailer';
import { getSmtpSettings } from './db/queries';

export async function verifyConnection() {
  const settings = getSmtpSettings();
  if (!settings || !settings.host) throw new Error('SMTP not configured');

  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: {
      user: settings.user,
      pass: settings.pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
    name: settings.host, // Required by some VPS SMTP servers for EHLO
    debug: true,
    logger: true,
  });

  return await transporter.verify();
}

export async function sendEmail({ to, subject, body, html }: { to: string; subject: string; body: string; html?: string }) {
  const settings = getSmtpSettings();
  if (!settings || !settings.host || !settings.user) {
    throw new Error('Email settings are not configured.');
  }

  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: {
      user: settings.user,
      pass: settings.pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
    debug: true,
    logger: true,
  });

  const from = settings.fromEmail || settings.user;

  console.log('Attempting to send email:', {
    to,
    from,
    host: settings.host,
    port: settings.port,
    secure: settings.secure
  });

  const info = await transporter.sendMail({
    from: `"${settings.fromName}" <${from}>`,
    to,
    subject,
    text: body,
    html: html || body.replace(/\n/g, '<br>'),
    envelope: {
      from: settings.user,
      to: [to]
    }
  });

  console.log('Email sent successfully. Message ID:', info.messageId);
  console.log('Server response:', info.response);

  return info;
}

import { smtpSecurity } from './smtp-connection';
import nodemailer from 'nodemailer';
import { configuredMailbox, mailboxSettings } from './mailboxes';
import type { MailRole } from './mail-roles';
function transport(role?: MailRole) {
  const settings = mailboxSettings(role);
  if (!settings?.host || !settings.user) throw new Error('Email settings are not configured.');
  const transporter = nodemailer.createTransport({ host: settings.host, port: settings.port, ...smtpSecurity(settings.port, settings.secure, settings.ignoreTLS), auth: { user: settings.user, pass: settings.pass }, tls: { rejectUnauthorized: true }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000 });
  return { settings, transporter };
}
export async function verifyConnection(role?: MailRole) {
  const { transporter } = transport(role);
  try { return await transporter.verify(); } finally { transporter.close(); }
}
export async function sendEmail({ to, subject, body, html, purpose, replyTo }: { to: string; subject: string; body: string; html?: string; purpose?: MailRole; replyTo?: string }) {
  const { settings, transporter } = transport(purpose);
  const from = settings.fromEmail || settings.user;
  const support = configuredMailbox('support');
  try {
    return await transporter.sendMail({ from: { name: settings.fromName, address: from }, to, subject, text: body, ...(html ? { html } : {}), replyTo: replyTo || support?.fromEmail || support?.user || from, envelope: { from, to: [to] } });
  } finally { transporter.close(); }
}

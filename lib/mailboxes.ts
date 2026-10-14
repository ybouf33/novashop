import { getDb } from '@/lib/db';
import { getSmtpSettings, type SmtpSettings } from '@/lib/db/queries';
import { MAIL_ROLES, type MailRole } from '@/lib/mail-roles';
import { maskSmtp, validateSmtp } from '@/lib/smtp-profiles';
function db() { const db = getDb(); db.exec('CREATE TABLE IF NOT EXISTS smtp_mailboxes (role TEXT PRIMARY KEY, settings TEXT NOT NULL)'); return db; }
export function configuredMailbox(role: MailRole): SmtpSettings | null {
  const row = db().prepare('SELECT settings FROM smtp_mailboxes WHERE role=?').get(role);
  return row ? JSON.parse(String(row.settings)) : null;
}
export function mailboxSettings(role?: MailRole) { return (role ? configuredMailbox(role) : null) || getSmtpSettings(); }
export function publicMailboxes() { return Object.fromEntries(Object.keys(MAIL_ROLES).map(role => [role, maskSmtp(configuredMailbox(role as MailRole))])); }
export function saveMailbox(role: MailRole, input: SmtpSettings) {
  const old = configuredMailbox(role);
  if (typeof input?.pass !== 'string') throw new Error('Enter a mailbox password.');
  const pass = !input.pass || input.pass === '********' ? old?.pass || '' : input.pass;
  if (!pass || !input.user?.trim()) throw new Error('Enter the username and password for this mailbox.');
  const settings = validateSmtp({ ...input, pass });
  db().prepare('INSERT INTO smtp_mailboxes(role,settings) VALUES(?,?) ON CONFLICT(role) DO UPDATE SET settings=excluded.settings').run(role, JSON.stringify(settings));
}
export function removeMailbox(role: MailRole) { db().prepare('DELETE FROM smtp_mailboxes WHERE role=?').run(role); }

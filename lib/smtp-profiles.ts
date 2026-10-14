import { smtpSecurity } from './smtp-connection';
import { getDb } from '@/lib/db';
import { getSmtpSettings, upsertSmtpSettings, type SmtpSettings } from '@/lib/db/queries';
import { normalizeSubscriberEmail } from '@/lib/store-content';
function db() {
  const db = getDb();
  db.exec('CREATE TABLE IF NOT EXISTS smtp_profiles (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, settings TEXT NOT NULL)');
  return db;
}
export function maskSmtp(settings: SmtpSettings | null) { return settings ? { ...settings, pass: settings.pass ? '********' : '' } : null; }
export function validateSmtp(input: SmtpSettings): SmtpSettings {
  if (!input || typeof input !== 'object') throw new Error('Invalid SMTP settings.');
  const strings = ['host','user','pass','fromName','fromEmail'] as const;
  for (const key of strings) if (typeof input[key] !== 'string' || input[key].length > 1000 || /[\r\n]/.test(input[key])) throw new Error('Invalid SMTP fields.');
  if (!input.host.trim() || /[\s/:]/.test(input.host.trim())) throw new Error('Enter an SMTP hostname, without https:// or a port.');
  if (!Number.isInteger(input.port) || input.port < 1 || input.port > 65535 || typeof input.secure !== 'boolean') throw new Error('Enter a valid SMTP port and encryption setting.');
  if (input.ignoreTLS !== undefined && typeof input.ignoreTLS !== 'boolean') throw new Error('Invalid encryption setting.');
  const pass = !input.pass || input.pass === '********' ? getSmtpSettings()?.pass || '' : input.pass;
  return { host: input.host.trim(), port: input.port, user: input.user.trim(), pass, fromName: input.fromName.trim(), fromEmail: normalizeSubscriberEmail(input.fromEmail || input.user), ignoreTLS: input.ignoreTLS === true, secure: smtpSecurity(input.port, input.secure, input.ignoreTLS).secure };
}
export function listSmtpProfiles() {
  const current = getSmtpSettings();
  return db().prepare('SELECT * FROM smtp_profiles ORDER BY name').all().map((row: Record<string, unknown>) => {
    const settings = JSON.parse(String(row.settings)) as SmtpSettings;
    return { id: Number(row.id), name: String(row.name), fromEmail: settings.fromEmail, host: settings.host, active: !!current && JSON.stringify(settings) === JSON.stringify(current) };
  });
}
export function saveSmtpProfile(name: unknown) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) throw new Error('Enter a profile name (up to 80 characters).');
  const settings = getSmtpSettings();
  if (!settings?.host) throw new Error('Save SMTP settings before creating a profile.');
  db().prepare('INSERT INTO smtp_profiles(name,settings) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET settings=excluded.settings').run(name.trim(), JSON.stringify(settings));
}
export function activateSmtpProfile(id: number) {
  const row = db().prepare('SELECT settings FROM smtp_profiles WHERE id=?').get(id);
  if (!row) throw new Error('SMTP profile not found.');
  return upsertSmtpSettings(JSON.parse(String(row.settings)));
}
export function deleteSmtpProfile(id: number) { db().prepare('DELETE FROM smtp_profiles WHERE id=?').run(id); }

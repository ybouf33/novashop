'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';
import { useEffect, useState } from 'react';
import { MAIL_ROLES, type MailRole } from '@/lib/mail-roles';
import type { SmtpSettings } from '@/lib/db/queries';
import { AdminCard, FormField, adminInput, adminButton } from '@/components/admin/ui/AdminUI';
type Boxes = Partial<Record<MailRole, SmtpSettings | null>>;
export function FunctionMailboxes({ defaults }: { defaults: SmtpSettings }) {
  const at = useAdminTranslation();
  const [boxes, setBoxes] = useState<Boxes>({});
  const [role, setRole] = useState<MailRole>('auth');
  const [edit, setEdit] = useState<SmtpSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recipient, setRecipient] = useState('');
  useEffect(() => { fetch('/api/admin/settings/mailboxes', { cache: 'no-store' }).then(async res => { const data = await res.json(); if (!res.ok) throw new Error(data.error); setBoxes(data.mailboxes); setLoaded(true); }).catch(err => setError(err.message)); }, []);
  const value = edit || boxes[role] || { host: defaults.host, port: defaults.port, secure: defaults.secure, ignoreTLS: defaults.ignoreTLS, user: '', pass: '', fromEmail: '', fromName: `VegasTech ${MAIL_ROLES[role].label.split(' / ')[0]}` };
  function change(patch: Partial<SmtpSettings>) { setEdit({ ...value,...patch }); }
  async function action(type: 'save' | 'remove' | 'test') {
    setBusy(true); setError(''); setNotice('');
    try {
      if (type === 'test' && (edit || !boxes[role])) {
        const saved = await fetch('/api/admin/settings/mailboxes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', role, settings: value }) });
        const result = await saved.json();
        if (!saved.ok) throw new Error(result.error || 'Could not save mailbox.');
        setBoxes(result.mailboxes); setEdit(null);
      }
      const res = await fetch(type === 'test' ? '/api/admin/settings/test-email' : '/api/admin/settings/mailboxes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(type === 'test' ? { to: recipient, purpose: role } : { action: type, role, settings: value }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not update mailbox.');
      if (data.mailboxes) { setBoxes(data.mailboxes); setEdit(null); }
      setNotice(type === 'test' ? 'Test email sent.' : type === 'remove' ? 'This function now uses the fallback SMTP mailbox.' : 'Mailbox saved. Emails for this function will use these credentials.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Request failed.'); } finally { setBusy(false); }
  }
  return <AdminCard title={at("Mailboxes by function")} subtitle={at("Each function uses its own email login and password. Unconfigured functions use the fallback SMTP settings below.")}>
    {error && <p role="alert" className="mb-3 text-sm text-rose-600">{at(error)}</p>}{notice && <p role="status" className="mb-3 text-sm text-emerald-700">{notice}</p>}
    <div className="mb-5 flex flex-wrap gap-2">{(Object.keys(MAIL_ROLES) as MailRole[]).map(key => <button type="button" key={key} disabled={busy} onClick={() => { if (edit && !window.confirm('Discard unsaved mailbox changes?')) return; setRole(key); setEdit(null); setNotice(''); }} className={`rounded-xl px-3 py-2 text-sm font-bold ${role === key ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{at(MAIL_ROLES[key].label)}{boxes[key] ? ' ✓' : ''}</button>)}</div>
    <p className="mb-4 text-sm text-slate-500">{at(MAIL_ROLES[role].description)}</p>
    <fieldset disabled={busy || !loaded} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2">{(['user','pass','fromName','fromEmail','host'] as const).map(field => <FormField key={field} label={{ user:'Username / Email',pass:'Password',fromName:'Sender name',fromEmail:'Sender email',host:'SMTP host' }[field]} hint={field === 'pass' && boxes[role] ? at("Leave blank to keep this mailbox’s password.") : field === 'fromEmail' ? at("Leave blank to use the username as the sender email.") : undefined}><input type={field === 'pass' ? 'password' : 'text'} autoComplete={field === 'pass' ? 'new-password' : 'off'} className={adminInput} value={value[field]} onChange={e => change({ [field]: e.target.value })} /></FormField>)}<FormField label={at("Port")}><input type="number" min={1} max={65535} className={adminInput} value={value.port} onChange={e => change({ port: Number(e.target.value), secure: Number(e.target.value) === 465, ignoreTLS: Number(e.target.value) === 465 ? false : value.ignoreTLS })} /></FormField></div>
    <FormField label={at("Connection encryption")} hint={at("Selecting encryption updates the port. Use the settings supplied by your email host.")}><select className={adminInput} value={value.ignoreTLS ? 'none' : value.secure ? 'tls' : 'starttls'} onChange={e => { const secure = e.target.value === 'tls'; const ignoreTLS = e.target.value === 'none'; change({ secure, ignoreTLS, port: secure ? 465 : ignoreTLS ? 25 : 587 }); }}><option value="starttls">STARTTLS — 587</option><option value="tls">SSL/TLS — 465</option><option value="none">{at("No encryption")}</option></select></FormField>
    {value.ignoreTLS && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">{at("No encryption: your mailbox password and email content are sent unencrypted. Your server must allow plaintext SMTP authentication.")}</p>}
    <div className="flex flex-wrap gap-3"><button type="button" className={adminButton.primary} onClick={() => void action('save')}>{at("Save") + " "}{at(MAIL_ROLES[role].label)} {" " + at("mailbox")}</button>{boxes[role] && <button type="button" className={adminButton.secondary} onClick={() => { if (window.confirm(at('Use the fallback mailbox for this function?'))) void action('remove'); }}>{at("Use fallback")}</button>}</div>
    <div className="flex flex-wrap gap-3 border-t pt-4"><input aria-label={at("Test email recipient")} type="email" placeholder={at("Test recipient email")} value={recipient} onChange={e => setRecipient(e.target.value)} className={adminInput} /><button type="button" className={adminButton.secondary} disabled={!recipient.trim()} onClick={() => void action('test')}>{at(edit || !boxes[role] ? "Save & send test email" : "Send test from this mailbox")}</button></div>
    </fieldset>
  </AdminCard>;
}

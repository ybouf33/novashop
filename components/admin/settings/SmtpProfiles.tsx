'use client';
import { useEffect, useState } from 'react';
import { AdminCard, adminButton } from '@/components/admin/ui/AdminUI';
import type { SmtpSettings } from '@/lib/db/queries';
type Profile = { id: number; name: string; fromEmail: string; host: string; active: boolean };
export function SmtpProfiles({ dirty, settings, onActivate }: { dirty: boolean; settings: SmtpSettings; onActivate: (settings: SmtpSettings) => void }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => { let live = true; fetch('/api/admin/settings/smtp/profiles', { cache: 'no-store' }).then(async res => { if (!res.ok) throw new Error('Could not load sender profiles.'); return res.json(); }).then(data => { if (live) setProfiles(data.profiles); }).catch(err => { if (live) setError(err.message); }); return () => { live = false; }; }, [settings]);
  async function update(action: string, id?: number) {
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await fetch('/api/admin/settings/smtp/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, id, name }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not update profile.');
      setProfiles(data.profiles);
      if (action === 'activate') onActivate(data.settings);
      setNotice(action === 'activate' ? 'Sender activated. New store emails will use this profile.' : action === 'save' ? 'Sender profile saved.' : 'Saved profile removed. Current SMTP settings remain in use.');
      if (action === 'save') setName('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update profile.'); } finally { setBusy(false); }
  }
  return <AdminCard title="Saved email senders" subtitle="Save different SMTP mailboxes and choose which sender your store uses. Switching applies to future store emails.">
    {error && <p role="alert" className="mb-3 text-sm text-rose-600">{error}</p>}{notice && <p role="status" className="mb-3 text-sm text-emerald-700">{notice}</p>}
    <div className="flex flex-wrap gap-2"><input value={name} onChange={e => setName(e.target.value)} maxLength={80} aria-label="Sender profile name" placeholder="Profile name, e.g. Store support" className="min-w-56 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm" /><button type="button" disabled={busy || dirty || !name.trim() || !settings.host} onClick={() => void update('save')} className={adminButton.secondary}>Save current sender as profile</button></div>
    {dirty && <p className="mt-2 text-xs text-amber-700">Save your SMTP changes before saving or switching profiles.</p>}
    <p className="mt-2 text-xs text-slate-500">Reusing a profile name updates that saved profile.</p>
    <div className="mt-4 space-y-3">{profiles.map(profile => <div key={profile.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-bold">{profile.name}{profile.active && <span className="ms-2 text-xs text-emerald-600">Active</span>}</p><p className="text-xs text-slate-500">{profile.fromEmail} · {profile.host}</p></div><div className="flex gap-3"><button type="button" disabled={busy || dirty || profile.active} className={adminButton.secondary} onClick={() => void update('activate', profile.id)}>Use sender</button><button type="button" disabled={busy} onClick={() => { if (window.confirm(`Remove saved profile “${profile.name}”?`)) void update('delete', profile.id); }} className="text-xs font-semibold text-rose-600">Remove</button></div></div>)}</div>
  </AdminCard>;
}

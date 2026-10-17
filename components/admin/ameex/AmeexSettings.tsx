'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Eye, EyeOff, LoaderCircle, Truck } from 'lucide-react';
import { AdminCard, adminButton, adminInput } from '@/components/admin/ui/AdminUI';

export function AmeexSettings({ onConnectionChange }: { onConnectionChange?: (linked: boolean) => void }) {
  const at = useAdminTranslation();
  const [linked, setLinked] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [apiId, setApiId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [sender, setSender] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [sandbox, setSandbox] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/ameex?action=settings', { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setApiId(data.settings.apiId); setSender(data.settings.sender || ''); setHasKey(data.settings.hasApiKey); setEnabled(data.settings.enabled); setSandbox(data.settings.sandbox);
        setLinked(data.settings.linked); setCheckedAt(data.settings.checkedAt); onConnectionChange?.(data.settings.linked);
        if (data.settings.hasApiKey) {
          setChecking(true);
          const verification = await fetch('/api/admin/ameex?action=connection', { signal: controller.signal, cache: 'no-store' });
          const verified = await verification.json();
          if (!verification.ok) throw new Error(verified.error);
          if (!controller.signal.aborted) {
            setLinked(verified.settings.linked); setCheckedAt(verified.settings.checkedAt);
            onConnectionChange?.(verified.settings.linked); setError(verified.settings.connectionError);
          }
        }
      } catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not verify Ameex.'); }
      finally { if (!controller.signal.aborted) { setLoading(false); setChecking(false); } }
    }
    void load();
    return () => controller.abort();
  }, [onConnectionChange]);
  return <AdminCard title={at("Ameex.ma delivery")} subtitle={at("Create a parcel automatically when you accept an order.")} actions={
    <span role="status" className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${linked && !editing && !dirty && !checking ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
      {checking || loading ? <LoaderCircle size={14} className="animate-spin" /> : linked && !editing && !dirty ? <CheckCircle2 size={14} /> : <Circle size={14} />}
      {checking || loading ? at("Checking connection…") : editing ? at("Connect API key") : dirty ? at("Unsaved changes") : linked ? at("Linked to Ameex API") : at("Not linked")}
    </span>
  }>
    {!loading && linked && !editing ? <div className="space-y-4">
      <p className="text-sm text-emerald-700">{at("Connection verified")}{checkedAt ? ` · ${new Date(checkedAt).toLocaleString()}` : ''}</p>
      <p className="text-sm text-slate-600">{at("API ID")}: {apiId} · {sandbox ? at("Sandbox") : at("Production")} · {at("API key")}: ••••••••{sender ? ` · ${at("Expéditeur")}: ${sender}` : ''}</p>
      <p className="text-sm text-slate-600">{at("Automatic parcel creation is") + " "}{enabled ? at("enabled") : at("disabled")}</p>
      <button type="button" className={adminButton.secondary} onClick={() => { setEditing(true); setApiKey(''); setShow(false); setMessage(''); setError(''); }}>{at("Change API key / settings")}</button>
      <Link href="/admin/ameex" className={adminButton.secondary}><Truck size={16} />{at("Open Ameex dashboard")}</Link>
    </div> : !loading && <form className="space-y-4" onSubmit={async event => {
      event.preventDefault(); setBusy(true); setChecking(true); setError(''); setMessage('');
      try {
        const response = await fetch('/api/admin/ameex', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'settings', apiId, apiKey, sender, enabled }) });
        const data = await response.json(); if (!response.ok) throw new Error(data.error);
        setApiKey(''); setHasKey(data.settings.hasApiKey); setSender(data.settings.sender || ''); setSandbox(data.settings.sandbox); setLinked(data.settings.linked); setCheckedAt(data.settings.checkedAt); setDirty(false); setEditing(false); setShow(false); onConnectionChange?.(data.settings.linked); setMessage(data.settings.linked ? 'Linked to Ameex API. Settings saved.' : 'Settings saved. Automatic parcel creation is disabled.');
      } catch (error) { setError(error instanceof Error ? error.message : 'Could not save settings.'); }
      finally { setBusy(false); setChecking(false); }
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-bold">{at("API ID")}<input value={apiId} onChange={e => { setApiId(e.target.value); setDirty(true); }} placeholder={at("22327")} inputMode="numeric" required className={adminInput} disabled={loading || busy} /></label>
        <label className="space-y-2 text-sm font-bold">{at("API key")}<div className="flex gap-2"><input type={show ? 'text' : 'password'} value={apiKey} onChange={e => { setApiKey(e.target.value); setDirty(true); }} placeholder={hasKey ? at("Saved securely · leave blank to keep") : at("Your Ameex API key")} required={!hasKey} autoComplete="new-password" className={adminInput} disabled={loading || busy} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? at("Hide API key") : at("Show API key")} className={adminButton.secondary}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
        <label className="space-y-2 text-sm font-bold sm:col-span-2">
          {at("Expéditeur / Sender ID")}
          <input value={sender} onChange={e => { setSender(e.target.value); setDirty(true); }} placeholder={at("Nom ou ID d’expéditeur (optionnel si par défaut dans Ameex)")} className={adminInput} disabled={loading || busy} />
          <span className="block text-xs font-normal text-slate-500">
            {at("Si Ameex indique « Veuillez choisir l'expéditeur », saisissez ici le nom ou l'ID de votre expéditeur Ameex, ou activez « Définir par défaut » sur votre profil expéditeur dans l'espace client Ameex (ameex.app).")}
          </span>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={e => { setEnabled(e.target.checked); setDirty(true); }} disabled={loading || busy} />{at("Create Ameex parcels when accepting orders")}</label>
      {linked && !editing && !dirty && checkedAt && <p className="text-xs text-emerald-700">{at("Connection verified") + " "}{new Date(checkedAt).toLocaleString()}{at(". Automatic parcel creation is") + " "}{enabled ? at("enabled") : at("disabled")}.</p>}
      {sandbox && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{at("Sandbox key configured. Parcels created with this key are test parcels. Use your production Ameex key for real deliveries.")}</p>}
      <p className="text-xs text-slate-500">{at("The saved key stays on the server. Cash-on-delivery orders send the order total in MAD; other payment methods send 0 MAD to collect. Matching checkout cities are selected automatically.")}</p>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
      <div className="flex flex-wrap gap-2"><button disabled={busy || loading} className={adminButton.primary}>{busy ? at("Verifying…") : editing ? at("Save & verify connection") : at("Link Ameex API")}</button><Link href="/admin/ameex" className={adminButton.secondary}><Truck size={16} />{at("Open Ameex dashboard")}</Link></div>
    </form>}
  </AdminCard>;
}

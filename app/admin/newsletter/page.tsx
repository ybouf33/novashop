'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';
import { useEffect, useState } from 'react';
import { AdminPageHeader, adminButton } from '@/components/admin/ui/AdminUI';
import { Download, RefreshCw } from 'lucide-react';
type Subscriber = { id: number; email: string; locale: string; subscribedAt: string };
export default function NewsletterAdmin() {
  const at = useAdminTranslation();
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  async function load() { setBusy(true); setError(''); try { const res = await fetch('/api/admin/newsletter', { cache: 'no-store' }); const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Could not load subscribers.'); setSubscribers(data.subscribers); } catch (err) { setError(err instanceof Error ? err.message : 'Could not load subscribers.'); } finally { setBusy(false); } }
  useEffect(() => { void load(); }, []);
  const rows = subscribers.filter(row => row.email.includes(query.toLowerCase().trim()));
  function download() {
    const cell = (value: string) => '"' + (/^[=+@\-]/.test(value) ? "'" : '') + value.replaceAll('"','""') + '"';
    const csv = ['Email,Language,Subscribed at', ...rows.map(row => [row.email, row.locale, row.subscribedAt].map(cell).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'newsletter-subscribers.csv'; link.click(); URL.revokeObjectURL(url);
  }
  return <div className="space-y-6"><AdminPageHeader title={at("Newsletter subscribers")} subtitle={at("Email addresses submitted through your store’s newsletter signup.")} actions={<><button onClick={() => void load()} disabled={busy} className={adminButton.secondary}><RefreshCw size={16} />{at("Refresh")}</button><button onClick={download} disabled={busy || !rows.length} className={adminButton.primary}><Download size={16} />{at("Export CSV")}</button></>} />
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-700">{error}</p>}
    <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="mb-4 text-lg font-bold">{subscribers.length} {" " + at("subscribers")}</p><input aria-label={at("Search subscriber email")} value={query} onChange={e => setQuery(e.target.value)} placeholder={at("Search email…")} className="mb-5 w-full max-w-md rounded-xl border border-slate-200 px-4 py-3" /><div className="overflow-x-auto"><table className="w-full text-start text-sm"><thead className="border-b text-slate-400"><tr><th className="p-3 text-start">{at("Email")}</th><th className="p-3 text-start">{at("Language")}</th><th className="p-3 text-start">{at("Subscribed")}</th></tr></thead><tbody>{rows.map(row => <tr key={row.id} className="border-b border-slate-100"><td className="p-3">{row.email}</td><td className="p-3">{row.locale.toUpperCase()}</td><td className="p-3">{new Date(row.subscribedAt).toLocaleString()}</td></tr>)}</tbody></table></div>{busy ? <p className="py-8 text-center">{at("Loading…")}</p> : !rows.length && <p className="py-8 text-center text-slate-500">{query ? at("No matching subscribers.") : at("No subscriptions yet.")}</p>}</div>
  </div>;
}

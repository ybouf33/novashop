'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe, Plus, Save, Trash2, Loader2, Check, AlertCircle } from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  FormField,
  Modal,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
} from '@/components/admin/ui/AdminUI';
import { cn } from '@/lib/utils';
import { type DbLanguage } from '@/lib/db/queries';

const BLANK: DbLanguage = {
  code: '',
  name: '',
  nativeName: '',
  dir: 'ltr',
  currency: 'USD',
  active: true,
};

export default function AdminLanguagesPage() {
  const at = useAdminTranslation();
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [draft, setDraft] = useState<DbLanguage | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<DbLanguage | null>(null);

  const load = async () => {
    try {
      const response = await fetch('/api/admin/languages');
      const isJson = response.headers.get('content-type')?.includes('application/json');
      if (isJson) {
        const data = await response.json();
        if (data.languages) setLanguages(data.languages);
      } else {
        setError(`Failed to load languages: Server returned status ${response.status}`);
      }
    } catch {
      setError('Failed to load languages.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async () => {
    if (!draft || !draft.code || !draft.name) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/languages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });

      const isJson = response.headers.get('content-type')?.includes('application/json');
      const data = isJson ? await response.json() : null;

      if (response.ok) {
        setNotice(`Language “${draft.name}” saved.`);
        setDraft(null);
        await load();
      } else {
        setError(data?.error || `Save failed with status ${response.status}`);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/languages?code=${deleting.code}`, {
        method: 'DELETE',
      });

      const isJson = response.headers.get('content-type')?.includes('application/json');
      const data = isJson ? await response.json() : null;

      if (response.ok) {
        setNotice(`Removed “${deleting.name}”.`);
        await load();
      } else {
        setError(data?.error || `Delete failed with status ${response.status}`);
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  return (
    <>
      <Link
        href="/admin/settings"
        className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-400 transition-colors hover:text-purple-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {at("Settings")}</Link>

      <AdminPageHeader
        title={at("Languages")}
        subtitle={at("Manage supported storefront languages and regional settings.")}
        actions={
          <button
            type="button"
            onClick={() => setDraft(BLANK)}
            className={adminButton.primary}
          >
            <Plus className="h-4 w-4" />
            {at("Add language")}</button>
        }
      />

      {error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
          <AlertCircle className="mt-px h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      {notice && !error && (
        <p className="mb-3 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] font-bold text-emerald-700">
          {notice}
        </p>
      )}

      {loading ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {languages.map((lang) => (
            <AdminCard key={lang.code} className={cn(!lang.active && 'opacity-60')}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-black text-slate-900">{lang.name}</h3>
                    <p className="text-[12px] font-medium text-slate-400">
                      {lang.nativeName} · {lang.code.toUpperCase()}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setDraft(lang)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  {lang.code !== 'en' && (
                    <button
                      type="button"
                      onClick={() => setDeleting(lang)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {lang.dir.toUpperCase()} · {lang.currency}
                </span>
                <StatusBadge
                  label={lang.active ? at("Active") : at("Inactive")}
                  tone={lang.active ? 'emerald' : 'slate'}
                />
              </div>
            </AdminCard>
          ))}
        </div>
      )}

      <Modal
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.code ? `Edit ${draft.name}` : at("Add language")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={save}
              disabled={busy || !draft?.code || !draft?.name}
              className={adminButton.primary}
            >
              {busy ? at("Saving…") : at("Save language")}
            </button>
          </>
        }
      >
        {draft && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={at("ISO Code")} required hint={at("e.g. en, fr, de, ar")}>
                <input
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toLowerCase() })}
                  placeholder={at("en")}
                  className={adminInput}
                  disabled={!!languages.find(l => l.code === draft.code && l !== draft)}
                />
              </FormField>
              <FormField label={at("Display Name")} required>
                <input
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder={at("English")}
                  className={adminInput}
                />
              </FormField>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={at("Native Name")} required>
                <input
                  value={draft.nativeName}
                  onChange={(e) => setDraft({ ...draft, nativeName: e.target.value })}
                  placeholder={at("English")}
                  className={adminInput}
                />
              </FormField>
              <FormField label={at("Currency")}>
                <input
                  value={draft.currency}
                  onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })}
                  placeholder={at("USD")}
                  className={adminInput}
                />
              </FormField>
            </div>
            <FormField label={at("Direction")}>
              <select
                value={draft.dir}
                onChange={(e) => setDraft({ ...draft, dir: e.target.value as 'ltr' | 'rtl' })}
                className={adminInput}
              >
                <option value="ltr">{at("Left to Right (LTR)")}</option>
                <option value="rtl">{at("Right to Left (RTL)")}</option>
              </select>
            </FormField>
            <div className="border-t border-slate-100 pt-4">
              <Toggle
                checked={draft.active}
                onChange={(active) => setDraft({ ...draft, active })}
                label={at("Active")}
                description={at("Make this language available on the storefront.")}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleting(null)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className={adminButton.danger}
            >
              {busy ? at("Deleting…") : at("Delete language")}
            </button>
          </>
        }
      >
        <p className="text-[13px] text-slate-600">
          {at("This will remove the language and all its translations. This action cannot be undone.")}</p>
      </Modal>
    </>
  );
}

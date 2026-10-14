'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Languages, Loader2, Sparkles, Check, AlertCircle, X } from 'lucide-react';
import { Modal, adminButton, adminInput } from '@/components/admin/ui/AdminUI';
import { useAdminSettings } from '@/context/AdminSettingsContext';
import { type DbLanguage } from '@/lib/db/queries';
import { translateWithPuter } from '@/lib/puter';
import { cn } from '@/lib/utils';

interface TranslateButtonProps {
  tableName: string;
  recordId?: string | number;
  /** Field name to source value map. e.g. { title: 'Shoes', description: '...' } */
  fields: Record<string, string>;
  /** Called when AI returns translations. Form should update its state with these. */
  onApply: (translations: Record<string, string>, locale: string) => void;
  className?: string;
  freeOnly?: boolean;
}

export function TranslateButton({
  tableName,
  recordId,
  fields,
  onApply,
  className,
  freeOnly = false,
}: TranslateButtonProps) {
  const at = useAdminTranslation();
  const { settings } = useAdminSettings();
  const [open, setOpen] = useState(false);
  const [languages, setLanguages] = useState<DbLanguage[]>([]);
  const [targetLocale, setTargetLocale] = useState('');
  const [loadingLangs, setLoadingLanguages] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [results, setResults] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadLanguages = async () => {
    setLoadingLanguages(true);
    try {
      const response = await fetch('/api/admin/languages');
      const data = await response.json();
      if (!response.ok) throw new Error('Could not load languages.');
      if (data.languages) {
        const active = data.languages.filter((l: DbLanguage) => l.active && l.code !== 'en');
        setLanguages(active);
        if (active.length > 0) setTargetLocale(active[0].code);
      }
    } catch {
      setError('Could not load store languages. Close and try again.');
    } finally {
      setLoadingLanguages(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadLanguages();
      setResults({});
      setError(null);
    }
  }, [open]);

  const translate = async () => {
    if (freeOnly || settings.aiProvider === 'puter') {
      setTranslating(true);
      setError(null);
      try {
        const targetLangName = languages.find((l) => l.code === targetLocale)?.name || targetLocale;
        const translated = await translateWithPuter(
          fields,
          targetLangName,
          freeOnly ? 'gpt-4o-mini' : settings.puterModel || 'gpt-4o-mini'
        );
        if (translated && Object.keys(translated).length > 0) {
          setResults(translated);
        } else {
          setError('Translation returned empty results.');
        }
      } catch (err: any) {
        setError(err.message || 'Puter AI translation failed.');
      } finally {
        setTranslating(false);
      }
      return;
    }

    const providers: { id: 'openai' | 'google' | 'openrouter'; key: string; model: string; name: string }[] = [
      { id: 'openai', key: settings.openaiKey, model: settings.openaiModel, name: 'OpenAI' },
      { id: 'google', key: settings.googleAiKey, model: settings.googleAiModel, name: 'Google AI' },
      { id: 'openrouter', key: settings.openrouterKey, model: settings.openrouterModel, name: 'OpenRouter' },
    ];

    // Reorder to put preferred provider first
    const orderedProviders = [
      ...providers.filter((p) => p.id === settings.aiProvider),
      ...providers.filter((p) => p.id !== settings.aiProvider),
    ];

    setTranslating(true);
    setError(null);

    let success = false;
    let lastError = '';

    for (const provider of orderedProviders) {
      if (!provider.key) continue;

      try {
        const targetLangName = languages.find((l) => l.code === targetLocale)?.name || targetLocale;
        const response = await fetch('/api/admin/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            object: fields,
            targetLanguage: targetLangName,
            apiKey: provider.key,
            model: provider.model,
            provider: provider.id,
          }),
        });

        const data = await response.json();
        if (response.ok && data.translated) {
          setResults(data.translated);
          success = true;
          break;
        } else {
          lastError = data.error || `${provider.name} failed.`;
        }
      } catch (err) {
        lastError = `Could not reach ${provider.name}.`;
      }
    }

    if (!success) {
      setError(lastError || 'No AI providers are configured with an API key.');
    }
    setTranslating(false);
  };

  const applyAndSave = async () => {
    if (Object.keys(results).length === 0) return;

    setSaving(true);
    try {
      // 1. If we have a recordId, persist to DB
      if (recordId) {
        for (const [fieldName, text] of Object.entries(results)) {
          const response = await fetch('/api/admin/translations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tableName,
              recordId,
              fieldName,
              locale: targetLocale,
              text,
            }),
          });
          if (!response.ok) throw new Error('Failed to save translations.');
        }
      }

      // 2. Update the parent form UI
      onApply(results, targetLocale);
      setOpen(false);
    } catch {
      setError('Failed to save translations to database.');
    } finally {
      setSaving(false);
    }
  };

  const isPuter = freeOnly || settings.aiProvider === 'puter';
  const configMap = {
    openai: { key: settings.openaiKey, name: 'OpenAI' },
    google: { key: settings.googleAiKey, name: 'Google AI' },
    openrouter: { key: settings.openrouterKey, name: 'OpenRouter' },
  };
  const hasAnyKey = isPuter || Object.values(configMap).some(p => p.key.trim().length > 0);

  return (
    <>
      <button
        type="button"
        disabled={freeOnly && !recordId}
        title={freeOnly && !recordId ? at("Save the product before translating.") : undefined}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition-colors hover:border-purple-200 hover:text-purple-600',
          className
        )}
      >
        <Sparkles className="h-3.5 w-3.5 text-purple-500" />
        {at("AI Translate")}</button>

      <Modal
        open={open}
        onClose={() => !translating && !saving && setOpen(false)}
        title={at("AI Content Translation")}
        subtitle={
          isPuter
            ? at("Uses your Puter free monthly allowance. Sign-in may be required. No API key or automatic fallback to paid providers.")
            : at("Automatically localize your titles, descriptions and features.")
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={translating || saving}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            {Object.keys(results).length > 0 ? (
              <button
                type="button"
                onClick={applyAndSave}
                disabled={saving || translating}
                className={adminButton.primary}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {at("Apply &")}{recordId ? at("Save") : at("Use")}
              </button>
            ) : (
              <button
                type="button"
                onClick={translate}
                disabled={translating || loadingLangs || languages.length === 0}
                className={adminButton.primary}
              >
                {translating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {at("Translate now")}</button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-bold text-rose-700">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" />
              {at(error)}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <p className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                {at("Target Language")}</p>
              {loadingLangs ? (
                <div className={cn(adminInput, 'flex items-center')}>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
                </div>
              ) : languages.length === 0 ? (
                <div className={cn(adminInput, 'text-slate-400')}>
                  {at("No other languages active.")}</div>
              ) : (
                <select
                  value={targetLocale}
                  onChange={(e) => setTargetLocale(e.target.value)}
                  disabled={saving || translating || Object.keys(results).length > 0}
                  className={adminInput}
                >
                  {languages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.nativeName})
                    </option>
                  ))}
                </select>
              )}
            </div>
            {Object.keys(results).length > 0 && (
              <button
                type="button"
                disabled={saving || translating}
                onClick={() => setResults({})}
                className="mb-1 text-[11px] font-bold text-purple-600 hover:underline"
              >
                {at("Clear results")}</button>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              {at("Fields to Translate")}</p>
            <div className="max-h-64 space-y-3 overflow-y-auto pe-1">
              {Object.keys(fields).map((fieldName) => (
                <div key={fieldName} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-slate-700 capitalize">
                      {fieldName}
                    </span>
                    {results[fieldName] && (
                      <span className="text-[10px] font-black text-emerald-600 uppercase">
                        {at("AI Translated")}</span>
                    )}
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-[12px] text-slate-500">
                    {fields[fieldName] || <span className="italic">{at("Empty")}</span>}
                  </div>
                  {results[fieldName] && (
                    <div className="animate-in slide-in-from-top-1 rounded-xl border border-emerald-100 bg-emerald-50/50 p-2.5 text-[12px] font-medium text-slate-900">
                      {results[fieldName]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {!hasAnyKey && (
            <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-[11px] font-medium leading-relaxed text-amber-800">
              {at("No AI providers are connected. Go to")}{' '}
              <Link href="/admin/integrations" className="font-bold underline">
                {at("Integrations")}</Link>{' '}
              {at("to activate Puter AI (Free) or add an API key for OpenAI, Google AI, or OpenRouter.")}</p>
          )}

          {recordId && (
            <p className="text-[11px] font-medium text-slate-400">
              {at("Applying will save these translations to the database for this record.")}</p>
          )}
        </div>
      </Modal>
    </>
  );
}

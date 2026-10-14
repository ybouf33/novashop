'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * One provider from `lib/integrations.ts`, rendered as an editable card.
 *
 * The card keeps a local draft and only writes to `AdminSettingsContext` when
 * Save is pressed, so the button does real work — the context persists to
 * localStorage on every change, which would otherwise make Save a no-op.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, RotateCcw, Save, Sparkles, Unplug } from 'lucide-react';
import {
  FormField,
  StatusBadge,
  Toggle,
  adminButton,
  adminInput,
} from '@/components/admin/ui/AdminUI';
import type { SiteSettings } from '@/context/AdminSettingsContext';
import type { IntegrationDef } from '@/lib/integrations';
import { cn } from '@/lib/utils';

type FieldValue = string | boolean;
type Draft = Record<string, FieldValue>;

/**
 * No integration field points at `verificationTags`, but the settings type
 * allows an array — guard so a card can never render one into an input.
 */
function valueOf(settings: SiteSettings, key: keyof SiteSettings): FieldValue {
  const value = settings[key];
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  return '';
}

function draftFrom(integration: IntegrationDef, settings: SiteSettings): Draft {
  const draft: Draft = {};
  integration.fields.forEach((field) => {
    draft[field.key] = valueOf(settings, field.key);
  });
  return draft;
}

export function IntegrationCard({
  integration,
  settings,
  connected,
  storedOnly = false,
  onSave,
}: {
  integration: IntegrationDef;
  settings: SiteSettings;
  connected: boolean;
  /** True when nothing is injected for this provider — credentials only. */
  storedOnly?: boolean;
  onSave: (patch: Partial<SiteSettings>) => void;
}) {
  const at = useAdminTranslation();
  const external = useMemo(() => draftFrom(integration, settings), [integration, settings]);
  const [draft, setDraft] = useState<Draft>(external);
  const [saved, setSaved] = useState(false);

  /**
   * Re-seed when the stored value changes — after hydration, or after this card
   * saves. Serialised, so a different card's save cannot clear an edit that is
   * in progress here.
   */
  const externalKey = JSON.stringify(external);
  useEffect(() => {
    setDraft(JSON.parse(externalKey) as Draft);
  }, [externalKey]);

  const dirty = JSON.stringify(draft) !== externalKey;

  const set = (key: string, value: FieldValue) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const save = () => {
    // The select only offers the four valid `ChatProvider` values, and `coerce`
    // in the context resets anything else, so widening back is safe here.
    onSave(draft as Partial<SiteSettings>);
    setSaved(true);
  };

  const revert = () => {
    setDraft(JSON.parse(externalKey) as Draft);
    setSaved(false);
  };

  const disconnect = () => {
    const cleared: Draft = {};
    integration.fields.forEach((field) => {
      cleared[field.key] = typeof draft[field.key] === 'boolean' ? false : '';
    });
    setDraft(cleared);
    onSave(cleared as Partial<SiteSettings>);
    setSaved(false);
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/70 bg-white">
      <div className="flex items-start gap-3 p-4 sm:p-5">
        <span
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[12px] font-black',
            integration.accent
          )}
        >
          {integration.mark}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13.5px] font-black tracking-tight text-slate-900">
              {integration.name}
            </h3>
            <StatusBadge
              label={connected ? at("Connected") : at("Not connected")}
              tone={connected ? 'emerald' : 'slate'}
              dot
            />
            {storedOnly && <StatusBadge label={at("Stored only")} tone="amber" />}
          </div>
          <p className="mt-1 text-[11.5px] font-medium leading-relaxed text-slate-400">
            {integration.description}
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-3.5 px-4 pb-4 sm:px-5">
        {integration.id === 'ai_helper' && draft.aiProvider === 'puter' && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-emerald-950">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <span className="text-[12px] font-black text-emerald-800">
                {at("Puter.js AI Active (Zero Config)")}</span>
            </div>
            <p className="text-[11.5px] font-medium leading-relaxed text-emerald-700">
              {at("Multi-language translations will be processed via")}{' '}
              <a
                href="https://docs.puter.com/getting-started/"
                target="_blank"
                rel="noreferrer"
                className="font-bold underline decoration-emerald-300 underline-offset-2 hover:text-emerald-900"
              >
                {at("docs.puter.com")}</a>
              {at(". Third-party API keys (OpenAI, Google Gemini, OpenRouter) are bypassed and hidden.")}</p>
          </div>
        )}

        {integration.fields
          .filter((field) => {
            if (integration.id === 'ai_helper') {
              const isPuter = draft.aiProvider === 'puter';
              if (isPuter) {
                // When Puter is active, hide all other APIs
                return field.key === 'aiProvider' || field.key === 'puterModel';
              } else {
                // When Puter is not active, hide puterModel
                return field.key !== 'puterModel';
              }
            }
            return true;
          })
          .map((field) => {
          const value = draft[field.key];

          if (field.kind === 'toggle') {
            return (
              <Toggle
                key={String(field.key)}
                checked={value === true}
                onChange={(next) => set(String(field.key), next)}
                label={at(field.label)}
                description={field.help}
              />
            );
          }

          if (field.kind === 'select') {
            return (
              <FormField key={String(field.key)} label={at(field.label)} hint={field.help}>
                <select
                  value={typeof value === 'string' ? value : ''}
                  onChange={(event) => set(String(field.key), event.target.value)}
                  className={adminInput}
                >
                  {(field.options ?? []).map((option) => (
                    <option key={option.value} value={option.value}>
                      {at(option.label)}
                    </option>
                  ))}
                </select>
              </FormField>
            );
          }

          return (
            <FormField key={String(field.key)} label={at(field.label)} hint={field.help}>
              <input
                value={typeof value === 'string' ? value : ''}
                onChange={(event) => set(String(field.key), event.target.value)}
                placeholder={field.placeholder}
                spellCheck={false}
                autoComplete="off"
                className={cn(adminInput, 'font-mono text-[12px]')}
              />
            </FormField>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
        <a
          href={integration.docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="me-auto inline-flex items-center gap-1.5 text-[11.5px] font-bold text-slate-400 transition-colors hover:text-purple-600"
        >
          {at("Setup guide")}<ExternalLink className="h-3 w-3" />
        </a>

        {saved && !dirty && (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-black text-emerald-600">
            <Check className="h-3.5 w-3.5" />
            {at("Saved")}</span>
        )}

        {connected && !dirty && (
          <button type="button" onClick={disconnect} className={adminButton.ghost}>
            <Unplug className="h-4 w-4" />
            {at("Disconnect")}</button>
        )}

        {dirty && (
          <button type="button" onClick={revert} className={adminButton.ghost}>
            <RotateCcw className="h-4 w-4" />
            {at("Revert")}</button>
        )}

        <button
          type="button"
          onClick={save}
          disabled={!dirty}
          className={cn(adminButton.primary, !dirty && 'opacity-40')}
        >
          <Save className="h-4 w-4" />
          {at("Save")}</button>
      </div>
    </div>
  );
}

export default IntegrationCard;

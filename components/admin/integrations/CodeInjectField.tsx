'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * Free-form code block for `<head>` or the end of `<body>`.
 *
 * This is the catch-all for providers that don't have a card of their own:
 * whatever is pasted here is parsed and inserted verbatim by
 * `components/shared/SiteScripts.tsx` on every storefront page.
 *
 * Like `IntegrationCard`, it edits a local draft so Save is a real commit.
 */

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Code2, Eraser, RotateCcw, Save } from 'lucide-react';
import { StatusBadge, adminButton, adminInput } from '@/components/admin/ui/AdminUI';
import { cn } from '@/lib/utils';

export function CodeInjectField({
  label,
  target,
  hint,
  placeholder,
  value,
  onSave,
}: {
  label: string;
  /** Only used for the badge and the copy — the parent decides the setting key. */
  target: 'head' | 'body';
  hint: string;
  placeholder: string;
  value: string;
  onSave: (next: string) => void;
}) {
  const at = useAdminTranslation();
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(false);

  // Re-seed when the stored value changes: after hydration, or after a reset.
  useEffect(() => {
    setDraft(value);
    setSaved(false);
  }, [value]);

  const dirty = draft !== value;
  const lines = draft.trim() ? draft.trim().split('\n').length : 0;
  const hasScript = /<script[\s>]/i.test(draft);

  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Code2 className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-black tracking-tight text-slate-900">{at(label)}</span>
            <StatusBadge
              label={target === 'head' ? at("in <head>") : at("before </body>")}
              tone="slate"
            />
          </span>
          <span className="mt-0.5 block text-[11.5px] font-medium leading-relaxed text-slate-400">
            {at(hint)}
          </span>
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <textarea
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setSaved(false);
          }}
          rows={7}
          spellCheck={false}
          placeholder={placeholder}
          aria-label={at(label)}
          className={cn(
            adminInput,
            'min-h-40 resize-y bg-slate-900 py-3 font-mono text-[11.5px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-purple-500'
          )}
        />

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-slate-400">
          <span>
            {lines} {" " + at("line")}{lines === 1 ? '' : 's'}
          </span>
          <span>{draft.length} {" " + at("characters")}</span>
          {hasScript && (
            <span className="inline-flex items-center gap-1 text-amber-600">
              <AlertTriangle className="h-3 w-3" />
              {at("Contains a script tag — it will execute on every storefront page")}</span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-3 sm:px-5">
        {/* Always present so the buttons stay end-aligned. */}
        <span className="me-auto inline-flex items-center gap-1 text-[11.5px] font-black text-emerald-600">
          {saved && !dirty && (
            <>
              <Check className="h-3.5 w-3.5" />
              {at("Saved and live on the storefront")}</>
          )}
        </span>

        {draft.trim() !== '' && (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              setSaved(false);
            }}
            className={adminButton.ghost}
          >
            <Eraser className="h-4 w-4" />
            {at("Clear")}</button>
        )}

        {dirty && (
          <button
            type="button"
            onClick={() => {
              setDraft(value);
              setSaved(false);
            }}
            className={adminButton.ghost}
          >
            <RotateCcw className="h-4 w-4" />
            {at("Revert")}</button>
        )}

        <button
          type="button"
          onClick={() => {
            onSave(draft);
            setSaved(true);
          }}
          disabled={!dirty}
          className={cn(adminButton.primary, !dirty && 'opacity-40')}
        >
          <Save className="h-4 w-4" />
          {at("Save")}</button>
      </div>
    </div>
  );
}

export default CodeInjectField;

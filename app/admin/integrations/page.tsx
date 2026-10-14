'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileCode2,
  Info,
  Plug,
  Plus,
  RotateCcw,
  Save,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  AdminCard,
  AdminPageHeader,
  Modal,
  StatCard,
  StatusBadge,
  adminButton,
  adminInput,
  type BadgeTone,
} from '@/components/admin/ui/AdminUI';
import { AmeexSettings } from '@/components/admin/ameex/AmeexSettings';
import { IntegrationCard } from '@/components/admin/integrations/IntegrationCard';
import { CodeInjectField } from '@/components/admin/integrations/CodeInjectField';
import { countConnected, useAdminSettings, type SiteSettings } from '@/context/AdminSettingsContext';
import {
  GROUP_META,
  INTEGRATIONS,
  describeInjection,
  integrationsByGroup,
  isConnected,
  type IntegrationGroup,
  type InjectedTag,
} from '@/lib/integrations';
import { cn } from '@/lib/utils';

const GROUPS = Object.keys(GROUP_META) as IntegrationGroup[];

/**
 * Providers whose credentials are stored but never injected: they need a server
 * to call their APIs (product feed, list sync, message sending), which this demo
 * does not have. Saying so on the card is more useful than a badge that implies
 * traffic is flowing.
 */
const STORED_ONLY = new Set(['merchant', 'mailchimp', 'whatsapp', 'ai_helper']);

const KIND_TONE: Record<InjectedTag['kind'], BadgeTone> = {
  script: 'purple',
  meta: 'sky',
  raw: 'amber',
};

export default function AdminIntegrationsPage() {
  const at = useAdminTranslation();
  const {
    settings,
    isHydrated,
    syncToDb,
    resetSettings,
    addVerificationTag,
    updateVerificationTag,
    removeVerificationTag,
  } = useAdminSettings();

  const [group, setGroup] = useState<IntegrationGroup | 'all' | 'ameex'>('all');
  const [ameexLinked, setAmeexLinked] = useState(false);
  useEffect(() => {
    fetch('/api/admin/ameex?action=settings').then(r => r.ok ? r.json() : null).then(data => { if (data) setAmeexLinked(data.settings.linked); }).catch(() => {});
  }, []);
  const [resetOpen, setResetOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const injected = useMemo(() => describeInjection(settings), [settings]);
  const headTags = injected.filter((tag) => tag.target === 'head');
  const bodyTags = injected.filter((tag) => tag.target === 'body');

  const connectedCount = INTEGRATIONS.filter((integration) =>
    isConnected(settings, integration)
  ).length;

  const visibleGroups = group === 'all' ? GROUPS : group === 'ameex' ? [] : [group];

  const handleIntegrationSave = async (patch: Partial<SiteSettings>) => {
    try {
      await syncToDb(patch);
    } catch (err) {
      console.error('Failed to sync settings to database:', err);
    }
  };

  /** AdSense will not serve until this line is reachable at the domain root. */
  const adsTxt = settings.adsense.trim()
    ? `google.com, ${settings.adsense.trim().replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0`
    : '';

  const copyAdsTxt = async () => {
    try {
      await navigator.clipboard.writeText(adsTxt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_800);
    } catch {
      // Clipboard permission can be denied; the field is selectable as a fallback.
      setCopied(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={at("Integrations")}
        subtitle={at("Connect delivery, analytics, ads and marketing tools.")}
        actions={
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className={adminButton.secondary}
          >
            <RotateCcw className="h-4 w-4" />
            {at("Reset all")}</button>
        }
      />

      {!isHydrated && (
        <p className="mb-3 rounded-xl bg-slate-100 px-3.5 py-3 text-[12px] font-bold text-slate-500">
          {at("Reading saved settings…")}</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={at("Providers connected")}
          value={`${connectedCount + (ameexLinked ? 1 : 0)} / ${INTEGRATIONS.length + 1}`}
          hint={at("cards with a value saved")}
          icon={Plug}
        />
        <StatCard
          label={at("Tags injected")}
          value={String(injected.length)}
          hint={`${headTags.length} in head, ${bodyTags.length} in body`}
          icon={FileCode2}
        />
        <StatCard
          label={at("Verification meta")}
          value={String(settings.verificationTags.filter((tag) => tag.name.trim()).length)}
          hint={at("your own name/content pairs")}
          icon={Tag}
        />
        <StatCard
          label={at("Fields filled")}
          value={String(countConnected(settings))}
          hint={at("across every provider")}
        />
      </div>

      <nav
        aria-label={at("Integration groups")}
        className="-mx-4 mt-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:mx-0 sm:px-0"
      >
        {(['all', ...GROUPS, 'ameex'] as const).map((key) => {
          const active = group === key;
          const label = key === 'all' ? 'All' : key === 'ameex' ? 'Ameex.ma delivery' : GROUP_META[key].title;
          const count =
            key === 'all' ? INTEGRATIONS.length + 1 : key === 'ameex' ? 1 : integrationsByGroup(key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setGroup(key)}
              aria-pressed={active}
              className={cn(
                'flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-[12.5px] font-bold transition-colors',
                active
                  ? 'bg-purple-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-500 hover:text-purple-600'
              )}
            >
              {at(label)}
              <span
                className={cn(
                  'text-[11px] font-black',
                  active ? 'text-purple-200' : 'text-slate-300'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-5">
        {(group === 'all' || group === 'ameex') && <AmeexSettings onConnectionChange={setAmeexLinked} />}
        {visibleGroups.map((key) => (
          <section key={key}>
            <div className="mb-2.5">
              <h2 className="text-[15px] font-black tracking-tight text-slate-900">
                {GROUP_META[key].title}
              </h2>
              <p className="text-[12px] font-medium text-slate-400">
                {GROUP_META[key].description}
              </p>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              {integrationsByGroup(key).map((integration) => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  settings={settings}
                  connected={isConnected(settings, integration)}
                  storedOnly={STORED_ONLY.has(integration.id)}
                  onSave={handleIntegrationSave}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {group !== 'ameex' && <>
      {adsTxt && (
        <AdminCard
          title={at("ads.txt")}
          subtitle={at("AdSense checks this file before serving ads.")}
          className="mt-5"
        >
          <div className="flex gap-2">
            <input
              readOnly
              value={adsTxt}
              onFocus={(event) => event.currentTarget.select()}
              aria-label={at("ads.txt line")}
              className={cn(adminInput, 'font-mono text-[11.5px]')}
            />
            <button
              type="button"
              onClick={() => void copyAdsTxt()}
              className={cn(adminButton.secondary, 'shrink-0')}
            >
              <Copy className="h-4 w-4" />
              {copied ? at("Copied") : at("Copy")}
            </button>
          </div>
          <p className="mt-2.5 text-[11.5px] font-medium leading-relaxed text-slate-400">
            {at("Serve this at")}<span className="font-mono text-[11px]">{at("/ads.txt")}</span> {at("on your domain. In this project that means adding")}{' '}
            <span className="font-mono text-[11px]">{at("public/ads.txt")}</span> {at("— the admin panel can&apos;t write files, so it shows you the line instead.")}</p>
        </AdminCard>
      )}

      <section className="mt-5">
        <div className="mb-2.5">
          <h2 className="text-[15px] font-black tracking-tight text-slate-900">
            {at("Anything else")}</h2>
          <p className="text-[12px] font-medium text-slate-400">
            {at("For providers without a card above: add a verification meta tag, or paste their snippet directly.")}</p>
        </div>

        <div className="space-y-3">
          <AdminCard
            title={at("Verification meta tags")}
            subtitle={at("Rendered as <meta name content> in the storefront head.")}
            actions={
              <button type="button" onClick={addVerificationTag} className={adminButton.secondary}>
                <Plus className="h-4 w-4" />
                {at("Add tag")}</button>
            }
          >
            {settings.verificationTags.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-[12px] font-medium leading-relaxed text-slate-500">
                {at("None yet. Use this for services that verify ownership with a meta tag — Yandex, Norton, Ahrefs, Pinterest domain claims and so on. Google, Bing and Facebook already have their own fields above.")}</p>
            ) : (
              <ul className="space-y-2.5">
                {settings.verificationTags.map((tag) => (
                  <li key={tag.id} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <input
                      value={tag.name}
                      onChange={(event) =>
                        updateVerificationTag(tag.id, { name: event.target.value })
                      }
                      placeholder={at("yandex-verification")}
                      aria-label={at("Meta tag name")}
                      spellCheck={false}
                      className={cn(adminInput, 'font-mono text-[11.5px] sm:max-w-64')}
                    />
                    <input
                      value={tag.content}
                      onChange={(event) =>
                        updateVerificationTag(tag.id, { content: event.target.value })
                      }
                      placeholder={at("content value")}
                      aria-label={at("Meta tag content")}
                      spellCheck={false}
                      className={cn(adminInput, 'flex-1 font-mono text-[11.5px]')}
                    />
                    <button
                      type="button"
                      onClick={() => removeVerificationTag(tag.id)}
                      aria-label={`Remove ${tag.name || 'tag'}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 sm:h-11"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <p className="text-[11.5px] font-medium leading-relaxed text-slate-400">
                {at("These save to local storage as you type. Sync to the database to share them across devices.")}</p>
              <button
                type="button"
                onClick={() => handleIntegrationSave({ verificationTags: settings.verificationTags })}
                className={adminButton.primary}
              >
                <Save className="h-4 w-4" />
                {at("Sync Tags to DB")}</button>
            </div>
          </AdminCard>

          <CodeInjectField
            label={at("Custom head code")}
            target="head"
            hint={at("Goes into every storefront page's <head>. Meta tags, link tags, or a provider's own script snippet.")}
            placeholder={at("<meta name=\"my-provider\" content=\"abc123\">\n<script src=\"https://cdn.example.com/tag.js\" async></script>")}
            value={settings.customHead}
            onSave={(next) => handleIntegrationSave({ customHead: next })}
          />

          <CodeInjectField
            label={at("Custom body code")}
            target="body"
            hint={at("Appended just before </body>. Use for chat widgets, heatmap loaders and anything that should not block rendering.")}
            placeholder={at("<script>\n  window.myWidget = { id: \"abc123\" };\n</script>")}
            value={settings.customBodyEnd}
            onSave={(next) => handleIntegrationSave({ customBodyEnd: next })}
          />

          <div className="flex gap-3 rounded-2xl bg-amber-50 px-4 py-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-[11.5px] font-bold leading-relaxed text-amber-800">
              {at("Custom code runs with full access to the page. Only paste snippets from providers you trust — a third-party script here can read anything a shopper types, including at checkout.")}</p>
          </div>
        </div>
      </section>

      <AdminCard
        title={at("What gets injected")}
        subtitle={`${injected.length} tag${injected.length === 1 ? '' : 's'} from your current settings`}
        className="mt-5"
      >
        {injected.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-[12px] font-medium leading-relaxed text-slate-500">
            {at("Nothing yet. Save a value above and it appears here, along with where it lands in the document.")}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <TagList
              title={at("document.head")}
              tags={headTags}
              empty="No head tags configured."
            />
            <TagList
              title={at("end of document.body")}
              tags={bodyTags}
              empty="No body tags configured."
            />
          </div>
        )}

        <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
          <Note>
            {at("This list is produced by")}{' '}
            <span className="font-mono text-[11px]">{at("describeInjection()")}</span> {" " + at("in")}{' '}
            <span className="font-mono text-[11px]">{at("lib/integrations.ts")}</span> {at("— the same module")}<span className="font-mono text-[11px]">{at("SiteScripts")}</span> {at("reads, so it matches what actually renders.")}</Note>
          <Note>
            {at("Nothing is injected on")}<span className="font-mono text-[11px]">{at("/admin")}</span>
            {' '}{at("routes, so your own visits here stay out of the numbers.")}</Note>
          <Note>
            {at("Merchant Center, Mailchimp and WhatsApp store credentials only. They need a server to call their APIs, so no tag is emitted for them.")}</Note>
          <Note>
            {at("Search Console needs the sitemap too:")}{' '}
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-purple-600 underline decoration-purple-200 underline-offset-2"
            >
              {at("/sitemap.xml")}</a>{' '}
            {at("and")}{' '}
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-purple-600 underline decoration-purple-200 underline-offset-2"
            >
              {at("/robots.txt")}</a>{' '}
            {at("are generated from")}{' '}
            <span className="font-mono text-[11px]">{at("lib/site-pages.ts")}</span>.
          </Note>
          <Note>
            {at("Settings persist in this browser under")}{' '}
            <span className="font-mono text-[11px]">{at("novashop.settings")}</span> {at("in localStorage. They are per-device — there is no backend to share them from.")}</Note>
        </ul>
      </AdminCard>

      </>}

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={at("Reset every integration")}
        subtitle={at("Clears all fields, verification tags and custom code.")}
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className={adminButton.secondary}
            >
              {at("Cancel")}</button>
            <button
              type="button"
              onClick={() => {
                resetSettings();
                setResetOpen(false);
              }}
              className={adminButton.danger}
            >
              <RotateCcw className="h-4 w-4" />
              {at("Reset everything")}</button>
          </>
        }
      >
        <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">
          {countConnected(settings)} {at("field")}{countConnected(settings) === 1 ? '' : 's'} {at("will be cleared and the storefront will stop loading every tag listed above. This writes to localStorage immediately and cannot be undone.")}</p>
      </Modal>
    </>
  );
}

function TagList({
  title,
  tags,
  empty,
}: {
  title: string;
  tags: InjectedTag[];
  empty: string;
}) {
  const at = useAdminTranslation();
  return (
    <div>
      <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {at(title)}
      </p>
      {tags.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-[11.5px] font-medium text-slate-400">
          {empty}
        </p>
      ) : (
        <ul className="space-y-1.5">
          {tags.map((tag, index) => (
            <li
              key={`${tag.label}-${index}`}
              className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5"
            >
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-black text-slate-900">{tag.label}</span>
                  <StatusBadge label={tag.kind} tone={KIND_TONE[tag.kind]} />
                </span>
                <span className="mt-0.5 block break-all font-mono text-[10.5px] font-medium text-slate-400">
                  {tag.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2 text-[11.5px] font-medium leading-relaxed text-slate-500">
      <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-300" />
      <span>{children}</span>
    </li>
  );
}

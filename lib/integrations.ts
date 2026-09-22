/**
 * Declarative catalog of every third-party integration the admin panel can
 * configure. Both `components/shared/SiteScripts.tsx` (which injects the tags)
 * and `app/admin/integrations/page.tsx` (which renders the cards) read from
 * here, so adding a provider is a one-place change.
 *
 * Type-only import of `SiteSettings`, so this stays a plain module and can be
 * used from server components.
 */

import type { SiteSettings } from '@/context/AdminSettingsContext';

export type IntegrationGroup = 'google' | 'social' | 'analytics' | 'marketing' | 'ai';

export const GROUP_META: Record<
  IntegrationGroup,
  { title: string; description: string }
> = {
  google: {
    title: 'Google',
    description: 'Search Console, Analytics, Tag Manager, AdSense and Merchant Center.',
  },
  social: {
    title: 'Social & Ads',
    description: 'Pixels and conversion tags for paid social campaigns.',
  },
  analytics: {
    title: 'Analytics & UX',
    description: 'Session recording, heatmaps and privacy-friendly analytics.',
  },
  marketing: {
    title: 'Marketing & Support',
    description: 'Email platforms, live chat and messaging channels.',
  },
  ai: {
    title: 'AI & Translation',
    description: 'Connect AI services to automatically translate your catalog.',
  },
};

export type FieldKind = 'text' | 'toggle' | 'select';

export interface IntegrationField {
  key: keyof SiteSettings;
  label: string;
  placeholder?: string;
  help?: string;
  kind?: FieldKind;
  options?: { value: string; label: string }[];
}

export interface IntegrationDef {
  id: string;
  name: string;
  group: IntegrationGroup;
  description: string;
  docsUrl: string;
  /** Short mark for the logo tile. */
  mark: string;
  /** Tailwind classes for the logo tile. */
  accent: string;
  /** Field whose value decides the connected badge. */
  primary: keyof SiteSettings;
  fields: IntegrationField[];
}

export const INTEGRATIONS: IntegrationDef[] = [
  /* ------------------------------------------------------------- Google -- */
  {
    id: 'ga4',
    name: 'Google Analytics 4',
    group: 'google',
    description: 'Traffic, engagement and ecommerce reporting. Loads gtag.js on every storefront page.',
    docsUrl: 'https://support.google.com/analytics/answer/9539598',
    mark: 'GA',
    accent: 'bg-amber-50 text-amber-600',
    primary: 'ga4',
    fields: [
      {
        key: 'ga4',
        label: 'Measurement ID',
        placeholder: 'G-XXXXXXXXXX',
        help: 'Admin → Data streams → your web stream, top right.',
      },
    ],
  },
  {
    id: 'gtm',
    name: 'Google Tag Manager',
    group: 'google',
    description: 'Container that lets you manage other tags without touching code.',
    docsUrl: 'https://support.google.com/tagmanager/answer/6103696',
    mark: 'GTM',
    accent: 'bg-sky-50 text-sky-600',
    primary: 'gtm',
    fields: [
      { key: 'gtm', label: 'Container ID', placeholder: 'GTM-XXXXXXX' },
    ],
  },
  {
    id: 'gsc',
    name: 'Google Search Console',
    group: 'google',
    description: 'Verifies site ownership with a meta tag so you can submit the sitemap.',
    docsUrl: 'https://support.google.com/webmasters/answer/9008080',
    mark: 'GSC',
    accent: 'bg-emerald-50 text-emerald-600',
    primary: 'gscToken',
    fields: [
      {
        key: 'gscToken',
        label: 'Verification token',
        placeholder: 'kR3xR...content value only',
        help: 'Paste only the content value from the HTML tag method.',
      },
    ],
  },
  {
    id: 'adsense',
    name: 'Google AdSense',
    group: 'google',
    description: 'Serves display ads. Auto ads let Google place units for you.',
    docsUrl: 'https://support.google.com/adsense/answer/9274634',
    mark: 'Ads',
    accent: 'bg-blue-50 text-blue-600',
    primary: 'adsense',
    fields: [
      { key: 'adsense', label: 'Publisher ID', placeholder: 'ca-pub-0000000000000000' },
      { key: 'adsenseAutoAds', label: 'Enable Auto ads', kind: 'toggle' },
    ],
  },
  {
    id: 'merchant',
    name: 'Google Merchant Center',
    group: 'google',
    description: 'Product feed for Shopping ads and free listings.',
    docsUrl: 'https://support.google.com/merchants/answer/7439058',
    mark: 'MC',
    accent: 'bg-indigo-50 text-indigo-600',
    primary: 'merchantCenterId',
    fields: [
      { key: 'merchantCenterId', label: 'Merchant ID', placeholder: '123456789' },
    ],
  },
  {
    id: 'recaptcha',
    name: 'reCAPTCHA v3',
    group: 'google',
    description: 'Scores form submissions to block spam sign-ups and reviews.',
    docsUrl: 'https://developers.google.com/recaptcha/docs/v3',
    mark: 'rC',
    accent: 'bg-rose-50 text-rose-600',
    primary: 'recaptchaSiteKey',
    fields: [
      { key: 'recaptchaSiteKey', label: 'Site key', placeholder: '6Lc...' },
    ],
  },

  /* ------------------------------------------------------- Social & ads -- */
  {
    id: 'meta',
    name: 'Meta Pixel',
    group: 'social',
    description: 'Facebook and Instagram conversion tracking and retargeting audiences.',
    docsUrl: 'https://www.facebook.com/business/help/952192354843755',
    mark: 'f',
    accent: 'bg-blue-50 text-blue-600',
    primary: 'metaPixel',
    fields: [
      { key: 'metaPixel', label: 'Pixel ID', placeholder: '1234567890123456' },
      {
        key: 'facebookDomainVerify',
        label: 'Domain verification',
        placeholder: 'content value',
        help: 'Business Manager → Brand safety → Domains.',
      },
    ],
  },
  {
    id: 'tiktok',
    name: 'TikTok Pixel',
    group: 'social',
    description: 'Tracks conversions from TikTok ads and builds retargeting audiences.',
    docsUrl: 'https://ads.tiktok.com/help/article/get-started-pixel',
    mark: 'TT',
    accent: 'bg-slate-100 text-slate-700',
    primary: 'tiktokPixel',
    fields: [
      { key: 'tiktokPixel', label: 'Pixel ID', placeholder: 'CXXXXXXXXXXXXXXXXXX' },
    ],
  },
  {
    id: 'pinterest',
    name: 'Pinterest Tag',
    group: 'social',
    description: 'Conversion tracking for Pinterest shopping campaigns.',
    docsUrl: 'https://help.pinterest.com/en/business/article/install-the-pinterest-tag',
    mark: 'P',
    accent: 'bg-rose-50 text-rose-600',
    primary: 'pinterestTag',
    fields: [
      { key: 'pinterestTag', label: 'Tag ID', placeholder: '2612345678901' },
    ],
  },
  {
    id: 'snap',
    name: 'Snap Pixel',
    group: 'social',
    description: 'Measures Snapchat ad performance across the storefront.',
    docsUrl: 'https://businesshelp.snapchat.com/s/article/snap-pixel-about',
    mark: 'S',
    accent: 'bg-yellow-50 text-yellow-600',
    primary: 'snapPixel',
    fields: [
      { key: 'snapPixel', label: 'Pixel ID', placeholder: '00000000-0000-0000-0000-000000000000' },
    ],
  },

  /* ---------------------------------------------------- Analytics & UX -- */
  {
    id: 'clarity',
    name: 'Microsoft Clarity',
    group: 'analytics',
    description: 'Free session recordings, heatmaps and rage-click detection.',
    docsUrl: 'https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-setup',
    mark: 'C',
    accent: 'bg-cyan-50 text-cyan-600',
    primary: 'clarity',
    fields: [
      { key: 'clarity', label: 'Project ID', placeholder: 'abcdefghij' },
    ],
  },
  {
    id: 'hotjar',
    name: 'Hotjar',
    group: 'analytics',
    description: 'Heatmaps, funnels and on-site surveys.',
    docsUrl: 'https://help.hotjar.com/hc/en-us/articles/115009336727',
    mark: 'H',
    accent: 'bg-orange-50 text-orange-600',
    primary: 'hotjar',
    fields: [
      { key: 'hotjar', label: 'Site ID', placeholder: '3456789' },
    ],
  },
  {
    id: 'bing',
    name: 'Bing Webmaster Tools',
    group: 'analytics',
    description: 'Verifies the site with Bing so it indexes your sitemap.',
    docsUrl: 'https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b',
    mark: 'b',
    accent: 'bg-teal-50 text-teal-600',
    primary: 'bingVerify',
    fields: [
      { key: 'bingVerify', label: 'Verification token', placeholder: 'content value' },
    ],
  },
  {
    id: 'plausible',
    name: 'Plausible Analytics',
    group: 'analytics',
    description: 'Cookie-free, GDPR-friendly analytics as a lightweight alternative to GA4.',
    docsUrl: 'https://plausible.io/docs/plausible-script',
    mark: 'Pl',
    accent: 'bg-indigo-50 text-indigo-600',
    primary: 'plausibleDomain',
    fields: [
      { key: 'plausibleDomain', label: 'Domain', placeholder: 'novashop.com' },
    ],
  },

  /* ------------------------------------------------ Marketing & support -- */
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    group: 'marketing',
    description: 'Syncs newsletter sign-ups from the storefront footer to an audience.',
    docsUrl: 'https://mailchimp.com/developer/marketing/guides/quick-start/',
    mark: 'MC',
    accent: 'bg-yellow-50 text-yellow-700',
    primary: 'mailchimpKey',
    fields: [
      { key: 'mailchimpKey', label: 'API key', placeholder: 'xxxxxxxx-us21' },
      { key: 'mailchimpListId', label: 'Audience / list ID', placeholder: 'a1b2c3d4e5' },
    ],
  },
  {
    id: 'chat',
    name: 'Live chat widget',
    group: 'marketing',
    description: 'Adds a support bubble to every storefront page.',
    docsUrl: 'https://www.intercom.com/help/en/articles/167-install-intercom-on-your-website',
    mark: 'Chat',
    accent: 'bg-purple-50 text-purple-600',
    primary: 'chatAppId',
    fields: [
      {
        key: 'chatProvider',
        label: 'Provider',
        kind: 'select',
        options: [
          { value: 'none', label: 'None' },
          { value: 'intercom', label: 'Intercom' },
          { value: 'crisp', label: 'Crisp' },
          { value: 'tawk', label: 'Tawk.to' },
        ],
      },
      { key: 'chatAppId', label: 'App / website ID', placeholder: 'abc12345' },
    ],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    group: 'marketing',
    description: 'Shows a WhatsApp contact button on the help and contact pages.',
    docsUrl: 'https://faq.whatsapp.com/425247423114725',
    mark: 'WA',
    accent: 'bg-emerald-50 text-emerald-600',
    primary: 'whatsapp',
    fields: [
      { key: 'whatsapp', label: 'Phone number', placeholder: '+62 812 3456 7890' },
    ],
  },

  /* ------------------------------------------------------------------ AI -- */
  {
    id: 'ai_helper',
    name: 'AI Content Helper',
    group: 'ai',
    description: 'Automatically translate product and category content. Configure your preferred provider; the system will automatically fall back to others if the primary fails.',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    mark: 'AI',
    accent: 'bg-emerald-50 text-emerald-600',
    primary: 'aiProvider',
    fields: [
      {
        key: 'aiProvider',
        label: 'Primary Provider',
        kind: 'select',
        options: [
          { value: 'puter', label: 'Puter.com AI (Free · Zero Config · Recommended)' },
          { value: 'openai', label: 'OpenAI (ChatGPT)' },
          { value: 'google', label: 'Google AI (Gemini)' },
          { value: 'openrouter', label: 'OpenRouter' },
        ],
        help: 'Choose your translation AI provider. Puter.com works out-of-the-box without API keys.',
      },
      {
        key: 'puterModel',
        label: 'Puter AI Model',
        kind: 'select',
        options: [
          { value: 'gpt-4o-mini', label: 'GPT-4o mini (Fast & Recommended)' },
          { value: 'gpt-4o', label: 'GPT-4o (High Accuracy)' },
          { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash' },
          { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
        ],
        help: 'Unified model served via Puter.com AI.',
      },
      {
        key: 'openaiKey',
        label: 'OpenAI API Key',
        placeholder: 'sk-...',
        help: 'Get this from platform.openai.com',
      },
      {
        key: 'openaiModel',
        label: 'OpenAI Model',
        kind: 'select',
        options: [
          { value: 'gpt-4o', label: 'GPT-4o (High Quality)' },
          { value: 'gpt-4o-mini', label: 'GPT-4o mini (Fast & Cheap)' },
          { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
        ],
      },
      {
        key: 'googleAiKey',
        label: 'Google AI API Key',
        placeholder: 'AIza...',
        help: 'Get this from aistudio.google.com',
      },
      {
        key: 'googleAiModel',
        label: 'Google AI Model',
        kind: 'select',
        options: [
          { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (Free / Fast)' },
          { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro (Powerful)' },
          { value: 'gemini-1.0-pro', label: 'Gemini 1.0 Pro' },
        ],
      },
      {
        key: 'openrouterKey',
        label: 'OpenRouter API Key',
        placeholder: 'sk-or-...',
        help: 'Get this from openrouter.ai',
      },
      {
        key: 'openrouterModel',
        label: 'OpenRouter Model',
        kind: 'select',
        options: [
          { value: 'google/gemini-flash-1.5-8b:free', label: 'Gemini 1.5 Flash 8B (Free)' },
          { value: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B (Free)' },
          { value: 'qwen/qwen-2.5-7b-instruct:free', label: 'Qwen 2.5 7B (Free)' },
          { value: 'deepseek/deepseek-r1:free', label: 'DeepSeek R1 (Free)' },
          { value: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B (Free)' },
          { value: 'openrouter/auto', label: 'OpenRouter Auto' },
        ],
        help: 'Best free models for translation.',
      },
    ],
  },
];

export function integrationsByGroup(group: IntegrationGroup) {
  return INTEGRATIONS.filter((integration) => integration.group === group);
}

export function isConnected(settings: SiteSettings, integration: IntegrationDef) {
  if (integration.id === 'chat') {
    return settings.chatProvider !== 'none' && settings.chatAppId.trim().length > 0;
  }
  if (integration.id === 'ai_helper') {
    if (settings.aiProvider === 'puter') return true;
    const keyMap: Record<string, string> = {
      openai: settings.openaiKey,
      google: settings.googleAiKey,
      openrouter: settings.openrouterKey,
    };
    return (keyMap[settings.aiProvider] || '').trim().length > 0;
  }
  const value = settings[integration.primary];
  return typeof value === 'string' ? value.trim().length > 0 : Boolean(value);
}

export interface InjectedTag {
  /** Where the tag ends up in the document. */
  target: 'head' | 'body';
  kind: 'script' | 'meta' | 'raw';
  label: string;
  detail: string;
}

/**
 * Exactly what `SiteScripts` will render for the given settings. The admin
 * Integrations page shows this so the effect of a change is verifiable without
 * opening devtools.
 */
export function describeInjection(settings: SiteSettings): InjectedTag[] {
  const tags: InjectedTag[] = [];

  if (settings.ga4.trim()) {
    tags.push({
      target: 'head',
      kind: 'script',
      label: 'gtag.js',
      detail: `googletagmanager.com/gtag/js?id=${settings.ga4.trim()}`,
    });
    tags.push({ target: 'head', kind: 'script', label: 'GA4 config', detail: `gtag('config', '${settings.ga4.trim()}')` });
  }
  if (settings.gtm.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'GTM loader', detail: `container ${settings.gtm.trim()}` });
  }
  if (settings.gscToken.trim()) {
    tags.push({ target: 'head', kind: 'meta', label: 'google-site-verification', detail: settings.gscToken.trim() });
  }
  if (settings.bingVerify.trim()) {
    tags.push({ target: 'head', kind: 'meta', label: 'msvalidate.01', detail: settings.bingVerify.trim() });
  }
  if (settings.facebookDomainVerify.trim()) {
    tags.push({ target: 'head', kind: 'meta', label: 'facebook-domain-verification', detail: settings.facebookDomainVerify.trim() });
  }
  if (settings.adsense.trim()) {
    tags.push({
      target: 'head',
      kind: 'script',
      label: 'adsbygoogle.js',
      detail: `client=${settings.adsense.trim()}${settings.adsenseAutoAds ? ' (auto ads on)' : ''}`,
    });
  }
  if (settings.recaptchaSiteKey.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'reCAPTCHA v3', detail: `render=${settings.recaptchaSiteKey.trim()}` });
  }
  if (settings.metaPixel.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'Meta Pixel', detail: `fbq('init', '${settings.metaPixel.trim()}')` });
  }
  if (settings.tiktokPixel.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'TikTok Pixel', detail: `ttq.load('${settings.tiktokPixel.trim()}')` });
  }
  if (settings.pinterestTag.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'Pinterest Tag', detail: `pintrk('load', '${settings.pinterestTag.trim()}')` });
  }
  if (settings.snapPixel.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'Snap Pixel', detail: `snaptr('init', '${settings.snapPixel.trim()}')` });
  }
  if (settings.clarity.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'Microsoft Clarity', detail: `project ${settings.clarity.trim()}` });
  }
  if (settings.hotjar.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'Hotjar', detail: `site ${settings.hotjar.trim()}` });
  }
  if (settings.plausibleDomain.trim()) {
    tags.push({ target: 'head', kind: 'script', label: 'Plausible', detail: `data-domain=${settings.plausibleDomain.trim()}` });
  }
  if (settings.chatProvider !== 'none' && settings.chatAppId.trim()) {
    tags.push({
      target: 'body',
      kind: 'script',
      label: `${settings.chatProvider} widget`,
      detail: `id ${settings.chatAppId.trim()}`,
    });
  }

  settings.verificationTags
    .filter((tag) => tag.name.trim())
    .forEach((tag) => {
      tags.push({ target: 'head', kind: 'meta', label: tag.name.trim(), detail: tag.content.trim() || '(empty)' });
    });

  if (settings.customHead.trim()) {
    tags.push({
      target: 'head',
      kind: 'raw',
      label: 'Custom <head> code',
      detail: `${settings.customHead.trim().split('\n').length} line(s)`,
    });
  }
  if (settings.customBodyEnd.trim()) {
    tags.push({
      target: 'body',
      kind: 'raw',
      label: 'Custom end-of-body code',
      detail: `${settings.customBodyEnd.trim().split('\n').length} line(s)`,
    });
  }

  return tags;
}

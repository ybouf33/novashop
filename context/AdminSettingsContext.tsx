'use client';

/**
 * Third-party integration settings, edited in the admin panel and consumed by
 * `components/shared/SiteScripts.tsx` on the public storefront.
 *
 * There is no backend, so state lives in `localStorage`. It is read inside an
 * effect rather than during render: the server has no access to it, and reading
 * it during the first client render would produce a hydration mismatch.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'novashop.settings';

export interface VerificationTag {
  id: string;
  name: string;
  content: string;
}

export type ChatProvider = 'none' | 'intercom' | 'crisp' | 'tawk';

export interface SiteSettings {
  /* Google */
  ga4: string;
  gtm: string;
  gscToken: string;
  adsense: string;
  adsenseAutoAds: boolean;
  merchantCenterId: string;
  recaptchaSiteKey: string;

  /* Social & ads */
  metaPixel: string;
  facebookDomainVerify: string;
  tiktokPixel: string;
  pinterestTag: string;
  snapPixel: string;

  /* Analytics & UX */
  clarity: string;
  hotjar: string;
  bingVerify: string;
  plausibleDomain: string;

  /* Marketing & support */
  mailchimpKey: string;
  mailchimpListId: string;
  chatProvider: ChatProvider;
  chatAppId: string;
  whatsapp: string;

  /* Catch-all: anything not covered by a dedicated card above */
  verificationTags: VerificationTag[];
  customHead: string;
  customBodyEnd: string;

  /* AI & Translation */
  aiProvider: 'openai' | 'google' | 'openrouter' | 'puter';
  puterModel: string;
  openaiKey: string;
  openaiModel: string;
  googleAiKey: string;
  googleAiModel: string;
  openrouterKey: string;
  openrouterModel: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  ga4: '',
  gtm: '',
  gscToken: '',
  adsense: '',
  adsenseAutoAds: false,
  merchantCenterId: '',
  recaptchaSiteKey: '',

  metaPixel: '',
  facebookDomainVerify: '',
  tiktokPixel: '',
  pinterestTag: '',
  snapPixel: '',

  clarity: '',
  hotjar: '',
  bingVerify: '',
  plausibleDomain: '',

  mailchimpKey: '',
  mailchimpListId: '',
  chatProvider: 'none',
  chatAppId: '',
  whatsapp: '',

  verificationTags: [],
  customHead: '',
  customBodyEnd: '',

  aiProvider: 'openai',
  puterModel: 'gpt-4o-mini',
  openaiKey: '',
  openaiModel: 'gpt-4o',
  googleAiKey: '',
  googleAiModel: 'gemini-1.5-flash',
  openrouterKey: '',
  openrouterModel: 'google/gemini-flash-1.5-8b:free',
};

interface AdminSettingsContextType {
  settings: SiteSettings;
  /** False until the stored value has been read, so consumers can skip render. */
  isHydrated: boolean;
  updateSettings: (patch: Partial<SiteSettings>) => void;
  syncToDb: (patch?: Partial<SiteSettings>) => Promise<void>;
  setField: <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => void;
  resetSettings: () => void;
  addVerificationTag: () => void;
  updateVerificationTag: (id: string, patch: Partial<Omit<VerificationTag, 'id'>>) => void;
  removeVerificationTag: (id: string) => void;
}

const AdminSettingsContext = createContext<AdminSettingsContextType | undefined>(undefined);

/** Drops unknown keys and coerces types, so an old stored blob can't break the UI. */
function coerce(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const stored = raw as Record<string, unknown>;
  const next = { ...DEFAULT_SETTINGS };

  (Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]).forEach((key) => {
    const value = stored[key];
    if (value === undefined || value === null) return;

    if (key === 'verificationTags') {
      if (typeof value === 'string') {
        try {
          next.verificationTags = JSON.parse(value);
        } catch {
          next.verificationTags = [];
        }
        return;
      }
      if (!Array.isArray(value)) return;
      next.verificationTags = value
        .filter((tag): tag is Record<string, unknown> => !!tag && typeof tag === 'object')
        .map((tag, index) => ({
          id: typeof tag.id === 'string' ? tag.id : `tag-${index}`,
          name: typeof tag.name === 'string' ? tag.name : '',
          content: typeof tag.content === 'string' ? tag.content : '',
        }));
      return;
    }

    if (typeof DEFAULT_SETTINGS[key] === 'boolean') {
      (next[key] as boolean) = Boolean(value);
      return;
    }

    if (typeof value === 'string') {
      (next[key] as string) = value;
    }
  });

  if (!['none', 'intercom', 'crisp', 'tawk'].includes(next.chatProvider)) {
    next.chatProvider = 'none';
  }

  return next;
}

export function AdminSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        // 1. Read from localStorage (initial cache)
        const raw = window.localStorage.getItem(STORAGE_KEY);
        let current = raw ? coerce(JSON.parse(raw)) : DEFAULT_SETTINGS;

        // 2. Fetch from DB (Source of Truth)
        const response = await fetch('/api/admin/settings/general');
        const data = await response.json();
        if (data.settings) {
          // Merge all database fields into current settings
          const dbSettings = data.settings;
          const merged = { ...current };

          (Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]).forEach((key) => {
            if (dbSettings[key] !== undefined && dbSettings[key] !== null) {
              (merged[key] as any) = dbSettings[key];
            }
          });

          current = merged;
        }
        setSettings(current);
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setIsHydrated(true);
      }
    }
    void load();
  }, []);

  // Persist only after hydration, otherwise the first pass would immediately
  // overwrite stored settings with the defaults.
  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage full or unavailable (private mode) — settings stay in memory.
    }
  }, [settings, isHydrated]);

  const updateSettings = useCallback((patch: Partial<SiteSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const syncToDb = useCallback(async (patch?: Partial<SiteSettings>) => {
    const next = patch ? { ...settings, ...patch } : settings;
    if (patch) setSettings(next);

    try {
      await fetch('/api/admin/settings/general', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
    } catch (err) {
      console.error('Failed to sync settings to database:', err);
      throw err;
    }
  }, [settings]);

  const setField = useCallback(
    <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
      setSettings((current) => ({ ...current, [key]: value }));
    },
    []
  );

  const resetSettings = useCallback(() => {
    const next = DEFAULT_SETTINGS;
    setSettings(next);
    // Also reset DB
    void fetch('/api/admin/settings/general', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
  }, []);

  const addVerificationTag = useCallback(() => {
    setSettings((current) => ({
      ...current,
      verificationTags: [
        ...current.verificationTags,
        { id: `tag-${Date.now()}-${current.verificationTags.length}`, name: '', content: '' },
      ],
    }));
  }, []);

  const updateVerificationTag = useCallback(
    (id: string, patch: Partial<Omit<VerificationTag, 'id'>>) => {
      setSettings((current) => ({
        ...current,
        verificationTags: current.verificationTags.map((tag) =>
          tag.id === id ? { ...tag, ...patch } : tag
        ),
      }));
    },
    []
  );

  const removeVerificationTag = useCallback((id: string) => {
    setSettings((current) => ({
      ...current,
      verificationTags: current.verificationTags.filter((tag) => tag.id !== id),
    }));
  }, []);

  const value = useMemo(
    () => ({
      settings,
      isHydrated,
      updateSettings,
      syncToDb,
      setField,
      resetSettings,
      addVerificationTag,
      updateVerificationTag,
      removeVerificationTag,
    }),
    [
      settings,
      isHydrated,
      updateSettings,
      syncToDb,
      setField,
      resetSettings,
      addVerificationTag,
      updateVerificationTag,
      removeVerificationTag,
    ]
  );

  return <AdminSettingsContext.Provider value={value}>{children}</AdminSettingsContext.Provider>;
}

export function useAdminSettings() {
  const context = useContext(AdminSettingsContext);
  if (!context) {
    throw new Error('useAdminSettings must be used within an AdminSettingsProvider');
  }
  return context;
}

/** How many integrations currently have a value — drives the admin badges. */
export function countConnected(settings: SiteSettings) {
  const stringKeys = (Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]).filter(
    (key) => typeof DEFAULT_SETTINGS[key] === 'string' && key !== 'chatProvider'
  );
  const filled = stringKeys.filter((key) => String(settings[key]).trim().length > 0).length;
  return filled + (settings.chatProvider !== 'none' ? 1 : 0) + settings.verificationTags.filter((t) => t.name.trim()).length;
}

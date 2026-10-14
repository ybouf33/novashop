'use client';

/**
 * Locale state for the storefront.
 *
 * Admin English/Arabic preferences are stored separately from the storefront.
 *
 * Preference is stored twice on purpose — `localStorage` for the client, and a
 * cookie so a server component could read it on the first request without a
 * flash. Both use the keys in `lib/i18n/locales.ts`.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import { translate, type TranslationKey } from '@/lib/i18n/dictionaries';
import {
  DEFAULT_LOCALE,
  LOCALES as STATIC_LOCALES,
  LOCALE_COOKIE,
  LOCALE_STORAGE_KEY,
  isLocaleCode,
  type LocaleDef,
} from '@/lib/i18n/locales';

export type Translate = (
  key: TranslationKey,
  values?: Record<string, string | number>
) => string;

interface LocaleContextType {
  locale: string;
  def: LocaleDef;
  dir: 'ltr' | 'rtl';
  /** True once the stored preference has been read; use it to avoid a flash. */
  isHydrated: boolean;
  locales: LocaleDef[];
  setLocale: (code: string) => void;
  t: Translate;
}

const LocaleContext = createContext<LocaleContextType | null>(null);

export function LocaleProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: React.ReactNode;
  initialLocale?: string;
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin') ?? false;

  // Start with the server-provided locale if valid, otherwise fallback.
  const [stored, setStored] = useState(initialLocale);
  const [adminLocale, setAdminLocale] = useState('en');
  const [isHydrated, setIsHydrated] = useState(false);
  const [dbLocales, setDbLocales] = useState<LocaleDef[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch('/api/admin/languages');
        const data = await response.json();
        if (data.languages) {
          const mapped = data.languages
            .filter((l: { active: boolean; code: string; name: string; nativeName: string; dir: 'ltr' | 'rtl'; currency: string }) => l.active)
            .map((l: { active: boolean; code: string; name: string; nativeName: string; dir: 'ltr' | 'rtl'; currency: string }) => ({
              code: l.code,
              label: l.name,
              nativeLabel: l.nativeName,
              dir: l.dir,
              short: l.code.toUpperCase(),
              currency: l.currency,
            }));
          setDbLocales(mapped);
        }
      } catch {
        // Fallback to static locales if API fails
      }
    }

    try {
      const adminSaved = window.localStorage.getItem('novashop_admin_locale');
      if (adminSaved === 'en' || adminSaved === 'ar') setAdminLocale(adminSaved);
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (isLocaleCode(saved)) setStored(saved);
    } catch {
      // Private browsing can throw on localStorage access — the default is fine.
    }
    setIsHydrated(true);
    void load();
  }, []);

  const locales = useMemo(() => {
    if (dbLocales.length > 0) return dbLocales;
    return STATIC_LOCALES;
  }, [dbLocales]);

  const locale = isAdminRoute ? adminLocale : stored;

  const def = useMemo(() => {
    if (isAdminRoute) return STATIC_LOCALES.find(l => l.code === adminLocale) || STATIC_LOCALES[0];
    const found = locales.find((l) => l.code === locale);
    if (found) return found;
    return locales.find((l) => l.code === DEFAULT_LOCALE) ?? STATIC_LOCALES[0];
  }, [locale, locales, isAdminRoute, adminLocale]);

  // `<html>` attributes are set here rather than in the server layout because the
  // choice only exists on the client.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = def.code;
    root.dir = def.dir;
  }, [def]);

  const setLocale = useCallback((code: string) => {
    if (isAdminRoute) {
      if (code !== 'en' && code !== 'ar') return;
      setAdminLocale(code);
      try { window.localStorage.setItem('novashop_admin_locale', code); } catch {}
      return;
    }
    if (!isLocaleCode(code)) return;
    setStored(code);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, code);
    } catch {
      // Ignore — the cookie below still carries the preference.
    }
    // One year, readable by the server, no sensitive content.
    document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
  }, [isAdminRoute]);

  const t = useCallback<Translate>(
    (key, values) => translate(locale, key, values),
    [locale]
  );

  const value = useMemo<LocaleContextType>(
    () => ({ locale, def, dir: def.dir, isHydrated, locales, setLocale, t }),
    [locale, def, isHydrated, locales, setLocale, t]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale must be used inside LocaleProvider');
  return context;
}

/** Shorthand for components that only need the translate function. */
export function useT(): Translate {
  return useLocale().t;
}

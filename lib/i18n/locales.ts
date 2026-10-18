/**
 * Locale registry — the single file you edit to add a language.
 *
 * To add one (say Spanish):
 *   1. copy `dictionaries/en.ts` to `dictionaries/es.ts` and translate the values
 *   2. add `es` to `LOCALES` below and to `DICTIONARIES` in `dictionaries/index.ts`
 *
 * Nothing else changes. The switcher, `<html lang>`/`dir`, the `useT()` hook and
 * the persisted preference all read from this list.
 *
 * The admin panel is deliberately English-only, so `LocaleProvider` skips
 * `/admin` routes entirely — see `context/LocaleContext.tsx`.
 */

export interface LocaleDef {
  /** BCP 47 tag, used for `<html lang>` and `Intl` formatting. */
  code: string;
  /** English name, for the settings UI. */
  label: string;
  /** The language's own name, which is what the switcher shows. */
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  /** Short badge in the switcher — no flag emoji, since languages aren't countries. */
  short: string;
  /** Currency the prices are shown in for this locale. */
  currency: string;
}

export const LOCALES: LocaleDef[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr', short: 'EN', currency: 'USD' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr', short: 'FR', currency: 'EUR' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl', short: 'ع', currency: 'USD' },
];

/** First-visit default: the store opens in Arabic; visitors can switch freely. */
export const DEFAULT_LOCALE = 'ar';

export const LOCALE_CODES = LOCALES.map((locale) => locale.code);

export function localeDef(code: string): LocaleDef {
  return LOCALES.find((locale) => locale.code === code) ?? LOCALES[0];
}

export function isLocaleCode(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 2;
}

/** Cookie so a server component can read the preference on the first request. */
export const LOCALE_COOKIE = 'novashop_locale';
export const LOCALE_STORAGE_KEY = 'novashop.locale';

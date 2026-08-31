/**
 * Dictionary registry. Add a language here and in `lib/i18n/locales.ts` — those
 * are the only two files a new translation touches.
 *
 * Dictionaries are imported statically rather than lazily: there are three of
 * them and each is a few kilobytes of strings, so a dynamic import would add a
 * loading state for no real payload saving.
 */

import { en, type Dictionary, type TranslationKey } from './en';
import { fr } from './fr';
import { ar } from './ar';

export const DICTIONARIES: Record<string, Dictionary> = { en, fr, ar };

export type { Dictionary, TranslationKey };
export { en };

/**
 * Fills `{placeholder}` slots. Falls back to English for a key a translation is
 * missing, then to the key itself — so a typo shows up as the key rather than as
 * a blank space in the UI.
 */
export function translate(
  locale: string,
  key: TranslationKey,
  values?: Record<string, string | number>
) {
  const template = DICTIONARIES[locale]?.[key] ?? en[key] ?? key;
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match
  );
}

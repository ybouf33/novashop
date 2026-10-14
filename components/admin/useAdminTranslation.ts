'use client';
import { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useLocale } from '@/context/LocaleContext';
import { adminTranslate } from '@/lib/i18n/admin/translate';
export { adminTranslate } from '@/lib/i18n/admin/translate';
export function useAdminTranslation() {
  const { locale } = useLocale();
  return useCallback(<T extends ReactNode>(value: T): T => (typeof value === 'string' ? adminTranslate(value, locale) : value) as T, [locale]);
}

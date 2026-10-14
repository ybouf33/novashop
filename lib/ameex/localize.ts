import { en, type TranslationKey } from '@/lib/i18n/dictionaries';
import type { Translate } from '@/context/LocaleContext';
import type { DeliveryTracking } from './tracking';

export function ameexLabel(t: Translate, status: string, fallback: string) {
  const key = `ameex.status.${status}`;
  return key in en ? t(key as TranslationKey) : fallback;
}
export function ameexDescription(t: Translate, status: string) {
  const key = `ameex.description.${status}`;
  return t(key in en ? key as TranslationKey : 'ameex.unknownDescription');
}
export function ameexOrderLabel(t: Translate, tracking: DeliveryTracking) {
  const status = ameexLabel(t, tracking.status, tracking.label);
  return tracking.stale && tracking.events.length ? t('ameex.lastSaved', { status }) : status;
}

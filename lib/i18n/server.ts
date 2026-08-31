import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE } from './locales';

export async function getServerLocale() {
  const cookieStore = await cookies();
  return cookieStore.get(LOCALE_COOKIE)?.value || DEFAULT_LOCALE;
}

export const getLocaleFromServer = getServerLocale;


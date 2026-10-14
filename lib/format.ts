/** Shared display formatters. Kept dependency-free so both the storefront and
 *  the admin panel can use them from server or client components. */

let currencyCode = 'USD';
let localeCode = 'en-US';

/** Update the global formatting settings (client-side only). */
export function setFormatSettings(currency: string, locale: string) {
  if (currency) currencyCode = currency;
  if (locale) localeCode = locale;
}

/** Get the current currency symbol (e.g. "$", "€", "MAD"). */
export function getCurrencySymbol(currency = currencyCode, locale = localeCode) {
  try {
    const l = locale || 'en-US';
    const parts = new Intl.NumberFormat(l, {
      style: 'currency',
      currency: currency || 'USD',
    }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value || '$';
  } catch {
    return '$';
  }
}

/** `1234.5` -> `"MAD 1,234.50"` — always has a space between the code and digits. */
export function formatCurrency(value: number, currency = currencyCode, locale = localeCode) {
  try {
    const l = locale || 'en-US';
    const c = currency || 'USD';
    const formatter = new Intl.NumberFormat(l, {
      style: 'currency',
      currency: c,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    // Reconstruct from parts so we can insert a space between the currency
    // symbol/code and the number. Intl sometimes omits it (e.g. MAD50.00).
    const parts = formatter.formatToParts(value);
    let result = '';
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.type === 'currency') {
        result += part.value;
        // Insert a space if the next part is not already a literal with a space
        const next = parts[i + 1];
        if (next && next.type !== 'literal') {
          result += ' ';
        } else if (next && next.type === 'literal' && !next.value.includes(' ')) {
          // next is a literal but has no space (e.g. just narrow no-break space U+202F)
          result += ' ';
          i++; // skip the literal since we replaced it
        }
      } else {
        result += part.value;
      }
    }
    return result.trim();
  } catch (err) {
    console.error('formatCurrency error:', err);
    return `${currency || 'USD'} ${value.toFixed(2)}`;
  }
}

/** Replace all occurrences of "$10" with correctly formatted currency. */
export function formatTextCurrency(text: string, currency = currencyCode, locale = localeCode) {
  return text.replace(/\$([\d,]+(?:\.\d+)?)/g, (_, val) => {
    const numericValue = parseFloat(val.replace(/,/g, ''));
    if (isNaN(numericValue)) return `$${val}`;
    return formatCurrency(numericValue, currency, locale).replace(/\.00$/, '');
  });
}

/**
 * Replaces any price mentions in notification text (e.g. "$320.00", "for $54.98", "for MAD 100")
 * with the store's currently configured currency and locale.
 */
export function formatNotificationText(text: string, currency = currencyCode, locale = localeCode): string {
  if (!text) return '';
  return text
    .replace(
      /(for\s+)(?:[A-Za-z]{1,4}\s*|\$|€|£)?\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)(?:\s*[A-Za-z]{1,4})?/gi,
      (match, prefix, numStr) => {
        const val = parseFloat(numStr.replace(/,/g, ''));
        if (isNaN(val)) return match;
        return prefix + formatCurrency(val, currency, locale);
      }
    )
    .replace(
      /\$([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)/g,
      (match, numStr) => {
        const val = parseFloat(numStr.replace(/,/g, ''));
        if (isNaN(val)) return match;
        return formatCurrency(val, currency, locale);
      }
    );
}

/** `48912` -> `"48.9K"` — for KPI tiles where space is tight. */
export function formatCompact(value: number, locale = localeCode) {
  try {
    return new Intl.NumberFormat(locale || 'en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    return value.toString();
  }
}

/** `48912` -> `"48,912"` */
export function formatNumber(value: number, locale = localeCode) {
  try {
    return new Intl.NumberFormat(locale || 'en-US').format(value);
  } catch {
    return value.toString();
  }
}

/**
 * `"2026-08-14"` -> `"Aug 14, 2026"`. Dates in this project are authored as
 * plain `YYYY-MM-DD` strings, so they are parsed as UTC and rendered in UTC —
 * otherwise a negative-offset timezone shifts every date back by a day.
 */
export function formatDate(iso: string | null | undefined, fallback = '—') {
  if (!iso || typeof iso !== 'string') return fallback;
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** `"2026-08-14"` -> `"Aug 14"` for compact timelines. */
export function formatDateShort(iso: string | null | undefined, fallback = '—') {
  if (!iso || typeof iso !== 'string') return fallback;
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** `0.1234` -> `"+12.3%"`. Signed so trend chips read correctly. */
export function formatDelta(ratio: number) {
  const sign = ratio > 0 ? '+' : '';
  return `${sign}${(ratio * 100).toFixed(1)}%`;
}

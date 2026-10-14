import { ADMIN_AR } from './ar';
const entities: Record<string, string> = { '&quot;': '"', '&amp;': '&', '&apos;': "'", '&ldquo;': '“', '&rdquo;': '”', '&nbsp;': ' ', '&#39;': "'", '&lt;': '<', '&gt;': '>' };
export function adminTranslate(text: string, locale: string): string {
  const key = text.trim();
  const translated = locale === 'ar' && ADMIN_AR[key] ? text.replace(key, ADMIN_AR[key]) : text;
  return translated.replace(/&(?:quot|amp|apos|ldquo|rdquo|nbsp|#39|lt|gt);/g, entity => entities[entity]);
}

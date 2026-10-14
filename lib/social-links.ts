export const SOCIAL_PLATFORMS = ['Instagram','Twitter','X','WhatsApp','Facebook','Pinterest','YouTube','TikTok','LinkedIn','Snapchat','Telegram'] as const;
export function validSocialUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2000) return false;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}
export function normalizeSocialLinks(value: unknown) {
  if (!Array.isArray(value) || value.length > 30) throw new Error('Add at most 30 social links.');
  return value.filter(item => item && typeof item.url === 'string' && item.url.trim()).map(item => {
    if (!SOCIAL_PLATFORMS.includes(item.platform) || !validSocialUrl(item.url.trim())) throw new Error('Choose a platform and enter a valid https:// social link.');
    return { platform: String(item.platform), url: item.url.trim() };
  });
}

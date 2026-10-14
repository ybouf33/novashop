export type ProductArticle = { title: string; excerpt: string; body: { heading: string; paragraphs: string[]; image?: string }[] };
export function validateProductArticle(value: unknown): ProductArticle {
  if (!value || typeof value !== 'object') throw new Error('The AI returned an invalid article.');
  const v = value as Record<string, unknown>;
  const text = (s: unknown, max: number) => { if (typeof s !== 'string' || !s.trim() || s.length > max) throw new Error('Article text is missing or too long.'); return s.trim(); };
  if (!Array.isArray(v.body) || !v.body.length || v.body.length > 12) throw new Error('An article needs between 1 and 12 sections.');
  return { title: text(v.title, 200), excerpt: text(v.excerpt, 1500), body: v.body.map(section => {
    if (!section || !Array.isArray(section.paragraphs) || !section.paragraphs.length || section.paragraphs.length > 8) throw new Error('Invalid article section.');
    return { heading: text(section.heading, 250), paragraphs: section.paragraphs.map((p: unknown) => text(p, 4000)) };
  }) };
}
export function parseProductArticle(raw: string) { return validateProductArticle(JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))); }

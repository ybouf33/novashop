import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { getDb } from '@/lib/db';
import { getProductBy, listProducts, listLanguages, upsertBlogPost, upsertTranslation } from '@/lib/db/queries';
import { validateProductArticle } from '@/lib/product-blog';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  return NextResponse.json({ products: listProducts().map(p => ({ id:p.id, title:p.title, slug:p.slug, description:p.description, category:p.category, brand:p.brand, specs:p.specs, image:p.image, images:p.images })), languages: [{ code:'en', name:'English' }, ...listLanguages().filter(l => l.active && l.code !== 'en').map(l => ({ code:l.code, name:l.name }))] });
}
export async function POST(request: Request) {
  const admin = await getAdminSessionUser();
  if (!admin?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const input = await request.json();
    const product = getProductBy(Number(input.productId));
    if (!product) throw new Error('Product not found.');
    const languages = ['en', ...listLanguages().filter(l => l.active && l.code !== 'en').map(l => l.code)];
    const images = [...new Set([product.image,...(product.images || [])].filter(Boolean))];
    const articles = languages.map(locale => ({ locale, article: validateProductArticle(input.articles?.[locale]) }));
    articles.forEach(({article}) => { article.body = article.body.map((section, index) => ({ ...section, ...(images[index] ? { image:images[index] } : {}) })); });
    const article = articles[0].article;
    const slug = `${product.slug || 'product'}-guide-${randomUUID().slice(0,8)}`;
    const db = getDb();
    db.exec('CREATE TABLE IF NOT EXISTS product_blog_sources (slug TEXT PRIMARY KEY, product_id INTEGER NOT NULL)');
    db.exec('BEGIN IMMEDIATE');
    try {
      upsertBlogPost({ slug, ...article, cover:images[0] || '', category:'Tech', author:admin.name || 'VegasTech', authorRole:'VegasTech', status:'draft', readMinutes:Math.max(1,Math.ceil(article.body.flatMap(s=>s.paragraphs).join(' ').split(/\s+/).length/200)) });
      for (const {locale,article:translated} of articles.slice(1)) {
        for (const field of ['title','excerpt','body'] as const) upsertTranslation({ tableName:'blog_posts', recordId:slug, locale, fieldName:field, text:field === 'body' ? JSON.stringify(translated.body) : translated[field] });
      }
      db.prepare('INSERT INTO product_blog_sources(slug,product_id) VALUES(?,?)').run(slug, product.id);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return NextResponse.json({ slug });
  } catch (error) { return NextResponse.json({ error:error instanceof Error ? error.message : 'Could not save article.' }, { status:400 }); }
}

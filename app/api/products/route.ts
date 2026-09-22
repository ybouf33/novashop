import { NextResponse } from 'next/server';
import {
  createProduct,
  listCategories,
  listProducts,
  type ProductInput,
  listLanguages,
  getStoreSettings,
  upsertTranslation,
  type ListProductsOptions,
} from '@/lib/db/queries';
import { translateWithFallback } from '@/lib/ai';

/** SQLite writes, so this route can never be statically cached. */
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const includeDeleted = params.get('includeDeleted') === '1';
  const status = params.get('status');
  const includeTranslations = params.get('includeTranslations') === '1';

  const groups = params.getAll('groups');
  const brands = params.getAll('brands');
  const priceMax = params.get('priceMax') ? Number(params.get('priceMax')) : undefined;
  const minRating = params.get('minRating') ? Number(params.get('minRating')) : undefined;
  const onSaleOnly = params.get('onSaleOnly') === 'true';
  const inStockOnly = params.get('inStockOnly') === 'true';
  const query = params.get('q') || undefined;
  const locale = params.get('locale') || undefined;

  const options: ListProductsOptions = {
    includeDeleted,
    status: status === 'active' || status === 'draft' || status === 'archived' ? status : undefined,
    groups,
    brands,
    priceMax,
    minRating,
    onSaleOnly,
    inStockOnly,
    query,
    locale,
    includeTranslations,
  };

  const products = listProducts(options);
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  let body: Partial<ProductInput>;
  try {
    body = (await request.json()) as Partial<ProductInput>;
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  const title = String(body.title ?? '').trim();
  const price = Number(body.price);
  if (!title) return NextResponse.json({ error: 'Title is required.', field: 'title' }, { status: 400 });
  if (!Number.isFinite(price) || price <= 0) {
    return NextResponse.json({ error: 'Price must be greater than 0.', field: 'price' }, { status: 400 });
  }

  // Group must be one of the categories defined in the database, otherwise
  // the product would be invisible on /categories.
  const categories = listCategories();
  const group = categories.find((c) => c.name === body.group)?.name ?? categories[0]?.name ?? 'Fashion';

  const product = createProduct({
    ...body,
    title,
    price,
    group,
    category: String(body.category ?? group),
    brand: String(body.brand ?? 'VegasTech'),
  });

  // Auto-translate if AI is configured
  const settings = getStoreSettings();
  if (settings) {
    const activeLanguages = listLanguages().filter((l) => l.code !== 'en');
    for (const lang of activeLanguages) {
      try {
        const translated = await translateWithFallback(
          {
            title,
            category: String(body.category ?? group),
            description: String(body.description ?? ''),
            features: JSON.stringify(body.features ?? []),
          },
          lang.name,
          settings
        );

        if (translated) {
          const fields = ['title', 'category', 'description', 'features'] as const;
          fields.forEach((field) => {
            const text = translated[field as keyof typeof translated];
            if (text) {
              upsertTranslation({
                tableName: 'products',
                recordId: product.id,
                fieldName: field,
                locale: lang.code,
                text: text,
              });
            }
          });
        }
      } catch (err) {
        console.error(`Failed to auto-translate product ${product.id} for ${lang.code}:`, err);
      }
    }
  }

  return NextResponse.json({ product }, { status: 201 });
}

import { NextResponse } from 'next/server';
import { translateObject, translateText } from '@/lib/ai';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: {
    text?: string;
    object?: Record<string, string>;
    targetLanguage: string;
    apiKey: string;
    model?: string;
    provider?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 });
  }

  const { text, object, targetLanguage, apiKey, model, provider = 'openai' } = body;

  if (!apiKey) return NextResponse.json({ error: 'API key is required.' }, { status: 400 });
  if (!targetLanguage) return NextResponse.json({ error: 'Target language is required.' }, { status: 400 });

  const config = { provider: provider as any, apiKey, model: model || 'gpt-4o' };

  try {
    if (object) {
      const translated = await translateObject(object, targetLanguage, config);
      return NextResponse.json({ translated });
    } else if (text) {
      const translated = await translateText(text, targetLanguage, config);
      return NextResponse.json({ translated });
    } else {
      return NextResponse.json({ error: 'Provide text or object to translate.' }, { status: 400 });
    }
  } catch (err: any) {
    console.error('Translation error:', err);
    return NextResponse.json({ error: err.message || 'Translation failed.' }, { status: 500 });
  }
}

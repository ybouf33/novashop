/**
 * AI-powered translation via OpenAI, Google AI (Gemini), or OpenRouter.
 *
 * Used by the admin panel to automatically localize product and category content.
 */

export type AiProvider = 'openai' | 'google' | 'openrouter' | 'puter';

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model: string;
}

export async function translateText(
  text: string,
  targetLanguage: string,
  config: AiConfig
): Promise<string> {
  if (!config.apiKey) throw new Error(`${config.provider.toUpperCase()} API key is missing.`);
  if (!text.trim()) return '';

  if (config.provider === 'google') {
    return translateTextGoogle(text, targetLanguage, config.apiKey, config.model);
  }

  const baseUrl = config.provider === 'openrouter'
    ? 'https://openrouter.ai/api/v1'
    : 'https://api.openai.com/v1';

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
      ...(config.provider === 'openrouter' && {
        'HTTP-Referer': 'https://novashop.com',
        'X-Title': 'VegasTech Admin',
      }),
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        {
          role: 'system',
          content: `You are a professional translator for an e-commerce storefront called VegasTech.
Translate the following text to ${targetLanguage}.
Maintain the original tone and format (e.g., bullet points, technical specs).
Return only the translated text, nothing else.`,
        },
        {
          role: 'user',
          content: text,
        },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || `${config.provider.toUpperCase()} API request failed.`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content?.trim() || '';
}

async function translateTextGoogle(
  text: string,
  targetLanguage: string,
  apiKey: string,
  model: string
): Promise<string> {
  // Ensure model name has 'models/' prefix if required, but usually just the ID is enough
  // with the new v1 endpoint.
  const modelId = model.startsWith('models/') ? model : `models/${model}`;
  const url = `https://generativelanguage.googleapis.com/v1/${modelId}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `You are a professional translator for an e-commerce storefront called VegasTech.
Translate the following text to ${targetLanguage}.
Maintain the original tone and format (e.g., bullet points, technical specs).
Return only the translated text, nothing else.

Text to translate:
${text}`
        }]
      }],
      generationConfig: {
        temperature: 0.3,
      }
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Google AI request failed.');
  }

  const data = await response.json();
  return data.candidates[0]?.content?.parts[0]?.text?.trim() || '';
}

/**
 * Translates multiple fields at once to save on latency.
 */
export async function translateObject<T extends Record<string, string>>(
  obj: T,
  targetLanguage: string,
  config: AiConfig
): Promise<T> {
  if (!config.apiKey) throw new Error(`${config.provider.toUpperCase()} API key is missing. Please configure it in Settings.`);

  if (config.provider === 'google') {
    return translateObjectGoogle(obj, targetLanguage, config.apiKey, config.model);
  }

  const baseUrl = config.provider === 'openrouter'
    ? 'https://openrouter.ai/api/v1'
    : 'https://api.openai.com/v1';

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
      ...(config.provider === 'openrouter' && {
        'HTTP-Referer': 'https://novashop.com',
        'X-Title': 'VegasTech Admin',
      }),
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        {
          role: 'system',
          content: `You are a professional translator for an e-commerce storefront called VegasTech.
Translate the following JSON object values to ${targetLanguage}.
Maintain the original tone and format.
Return a JSON object with the same keys and translated values.`,
        },
        {
          role: 'user',
          content: JSON.stringify(obj),
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`${config.provider.toUpperCase()} API error: ${error.error?.message || response.statusText}`);
  }

  const data = await response.json();
  try {
    const result = JSON.parse(data.choices[0]?.message?.content || '{}');
    return result as T;
  } catch (err) {
    console.error(`Failed to parse ${config.provider.toUpperCase()} response as JSON:`, data.choices[0]?.message?.content);
    throw new Error('AI returned an invalid JSON format.');
  }
}

async function translateObjectGoogle<T extends Record<string, string>>(
  obj: T,
  targetLanguage: string,
  apiKey: string,
  model: string
): Promise<T> {
  const modelId = model.startsWith('models/') ? model : `models/${model}`;
  const url = `https://generativelanguage.googleapis.com/v1/${modelId}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `You are a professional translator for an e-commerce storefront called VegasTech.
Translate the following JSON object values to ${targetLanguage}.
Maintain the original tone and format.
Return a JSON object with the same keys and translated values.
IMPORTANT: Return ONLY valid JSON. No markdown formatting.

Text to translate (JSON):
${JSON.stringify(obj)}`
        }]
      }],
      generationConfig: {
        temperature: 0.2, // Lower temperature for more reliable JSON
        responseMimeType: 'application/json'
      }
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Google AI request failed.');
  }

  const data = await response.json();
  try {
    let text = data.candidates[0]?.content?.parts[0]?.text?.trim() || '{}';
    // Remove markdown code blocks if AI included them despite instructions
    text = text.replace(/^```json/, '').replace(/```$/, '').trim();
    return JSON.parse(text) as T;
  } catch (err) {
    console.error('Google AI JSON parse error:', data.candidates[0]?.content?.parts[0]?.text);
    throw new Error('Google AI returned an invalid JSON format.');
  }
}

/**
 * Tries multiple AI providers in order until one succeeds.
 */
export async function translateWithFallback<T extends Record<string, string>>(
  obj: T,
  targetLanguage: string,
  settings: any // StoreSettings
): Promise<T | null> {
  const providers: AiConfig[] = [
    { provider: 'openai', apiKey: settings.openaiKey, model: settings.openaiModel },
    { provider: 'google', apiKey: settings.googleAiKey, model: settings.googleAiModel },
    { provider: 'openrouter', apiKey: settings.openrouterKey, model: settings.openrouterModel },
  ];

  // Put preferred provider first
  const ordered = [
    ...providers.filter(p => p.provider === settings.aiProvider),
    ...providers.filter(p => p.provider !== settings.aiProvider)
  ];

  for (const config of ordered) {
    if (!config.apiKey) continue;
    try {
      return await translateObject(obj, targetLanguage, config);
    } catch (err) {
      console.error(`AI Fallback: ${config.provider} failed, trying next...`, err);
    }
  }

  return null;
}

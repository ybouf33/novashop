/** Only accept the requested fields; keep feature lists machine-readable. */
export function validateTranslationResult<T extends Record<string, string>>(source: T, result: unknown): T {
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('AI returned an invalid translation. Try again.');
  const output: Record<string, string> = {};
  for (const [key, original] of Object.entries(source)) {
    const value = (result as Record<string, unknown>)[key];
    if (typeof value !== 'string' || (original.trim() && !value.trim())) throw new Error(`AI did not translate ${key}. Try again.`);
    if (key === 'features') {
      const features: unknown = JSON.parse(value);
      const originalFeatures: unknown = JSON.parse(original);
      if (!Array.isArray(features) || !features.every(item => typeof item === 'string') || !Array.isArray(originalFeatures) || features.length !== originalFeatures.length) throw new Error('AI returned an invalid feature list. Try again.');
    }
    output[key] = value;
  }
  return output as T;
}

export type JsonObject = Record<string, unknown>;
export function object(value: unknown): JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as JsonObject : {};
}

export class AmeexError extends Error {
  constructor(message: string, public uncertain = false) { super(message); }
}

export async function requestAmeex(credentials: { apiId: string; apiKey: string }, path: string, fields?: Record<string, string>) {
  if (!credentials.apiId || !credentials.apiKey) throw new AmeexError('Save your Ameex API ID and API key in Integrations first.');
  let response: Response;
  try {
    response = await fetch(`https://api.ameex.app/customer/Delivery/${path}`, {
      method: fields ? 'POST' : 'GET',
      headers: { 'C-Api-Id': credentials.apiId, 'C-Api-Key': credentials.apiKey, ...(fields ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
      body: fields ? new URLSearchParams(fields).toString() : undefined,
      cache: 'no-store', signal: AbortSignal.timeout(25_000), redirect: 'error',
    });
  } catch { throw new AmeexError('Ameex did not respond. Check the Ameex dashboard before retrying parcel creation.', true); }
  let data: JsonObject;
  try { data = object(await response.json()); }
  catch { throw new AmeexError('Ameex returned an unreadable response. Check the Ameex dashboard.', true); }
  const api = object(data.api);
  if (response.status >= 500) throw new AmeexError(`Ameex is unavailable (${response.status}). Check the Ameex dashboard before retrying.`, true);
  // Cities can return authenticated city data without an explicit result type.
  // Keep mutation responses strict so an ambiguous parcel creation is never retried.
  if (response.ok && data.login === 'success' && path === 'Cities' && api.type == null && citiesFromResponse(api).length > 0) return api;
  if (response.ok && data.login === 'success' && api.type !== 'success' && api.type !== 'error') {
    throw new AmeexError('Ameex returned an unrecognized result. Check the Ameex dashboard before retrying.', true);
  }
  if (!response.ok || data.login !== 'success' || api.type !== 'success') {
    let message = typeof api.msg === 'string' && api.msg ? api.msg : 'Ameex rejected the request. Check your credentials and parcel details.';
    if (/choisir l['’]exp[eé]diteur/i.test(message)) {
      message = "Veuillez choisir l'expéditeur : le serveur indique automatiquement votre identifiant d'expéditeur (champ « business »). Si cette erreur persiste, vérifiez que votre profil expéditeur existe et est défini par défaut dans votre espace client Ameex (ameex.app), ou indiquez le nom/identifiant d'expéditeur dans Admin → Ameex → Paramètres.";
    }
    if (/crbt.*obligatoire/i.test(message)) {
      message = 'Ameex exige un montant COD (CRBT) valide : renseignez le total de la commande ou réglez son mode de paiement avant l’acceptation.';
    }
    throw new AmeexError(message.split(credentials.apiKey).join('[redacted]').split(credentials.apiId).join('[redacted]'));
  }
  return api;
}

export function citiesFromResponse(api: JsonObject): { id: string; name: string; postalCode?: string }[] {
  return (Array.isArray(api.cities) ? api.cities : Object.values(object(api.cities))).map(value => object(value))
    .filter(city => city.id != null && typeof city.name === 'string')
    .map(city => {
      const rawPostal = city.postal_code ?? city.postalCode ?? city.zip_code ?? city.zipcode ?? city.zip;
      const postalCode = typeof rawPostal === 'string' || typeof rawPostal === 'number' ? String(rawPostal).trim() : '';
      return { id: String(city.id), name: String(city.name).trim(), ...(postalCode ? { postalCode } : {}) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Never treat a generic response/status "code" as a parcel tracking number.
export function parcelCode(api: JsonObject): string {
  const data = object(api.data);
  const parcel = object(api.parcel ?? data.parcel);
  for (const value of [api.parcel_code, data.parcel_code, parcel.code, parcel.parcel_code, data.code]) {
    if (typeof value === 'string' && /^[A-Za-z0-9_-]{6,100}$/.test(value)) return value;
  }
  return '';
}

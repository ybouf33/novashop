import { trackingForOrders, trackingForCodes, parcelsInfoForCodes, syncParcelsWithOrders, fetchAllParcelsFromApi, orderParcelCode, type AmeexParcelApiInfo } from '@/lib/ameex/order-tracking';
import { NextResponse } from 'next/server';
import { getAdminSessionUser } from '@/lib/db/admin-session';
import { listOrders } from '@/lib/db/queries';
import { allKnownParcelCodes, allowVerifiedRetry, checkConnection, cities, credentials, linkParcel, listParcels, publicSettings, saveExternalParcelCodes, saveParcelDetails, saveAndVerifySettings } from '@/lib/ameex/service';
import { AmeexError, requestAmeex } from '@/lib/ameex/client';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    if (action === 'cities') return NextResponse.json({ cities: await cities() });
    if (action === 'statuses') return NextResponse.json({ data: await requestAmeex(credentials(), 'Parcels/Statuts') });
    if (action === 'settings') return NextResponse.json({ settings: publicSettings() });
    if (action === 'connection') return NextResponse.json({ settings: await checkConnection() });

    const fresh = url.searchParams.get('fresh') === '1' || url.searchParams.get('fresh') === 'true';
    const creds = credentials();
    let apiParcelsMap: Record<string, AmeexParcelApiInfo> = {};
    const knownCodes = creds.apiId && creds.apiKey ? allKnownParcelCodes() : [];
    let sync: { source: 'all' | 'known-codes' | 'none'; requested: number; received: number; error: string } | undefined;
    if (creds.apiId && creds.apiKey) {
      if (fresh) {
        // A live sync lists every parcel in the Ameex account (Parcels/Json) and then
        // refreshes the codes this store already knows about through MassInfo, which
        // every key — sandbox or production — supports.
        const listed = await fetchAllParcelsFromApi();
        for (const parcel of listed.parcels) apiParcelsMap[parcel.code] = parcel;
        const fromMassInfo = knownCodes.length > 0 ? await parcelsInfoForCodes(knownCodes) : {};
        for (const [code, info] of Object.entries(fromMassInfo)) {
          if (!apiParcelsMap[code]) apiParcelsMap[code] = info;
        }
        // Persist all newly discovered codes so future syncs know about them
        const allCodes = Object.keys(apiParcelsMap);
        if (allCodes.length > 0) saveExternalParcelCodes(allCodes);
        sync = {
          source: listed.parcels.length > 0 ? 'all' : allCodes.length > 0 ? 'known-codes' : 'none',
          requested: knownCodes.length,
          received: allCodes.length,
          error: listed.error,
        };
      } else if (knownCodes.length > 0) {
        apiParcelsMap = await parcelsInfoForCodes(knownCodes);
      }
      if (Object.keys(apiParcelsMap).length > 0) {
        syncParcelsWithOrders(apiParcelsMap);
      }
    }
    const parcels = listParcels();
    const orders = listOrders();
    const tracking = await trackingForOrders(orders, fresh);
    const apiParcels = Object.values(apiParcelsMap);

    return NextResponse.json({
      settings: publicSettings(),
      parcels,
      orders: orders.map(order => {
        const code = orderParcelCode(order);
        return {
          ...order,
          ameexTracking: tracking.get(order.id),
          ameexParcel: code ? apiParcelsMap[code] : undefined,
        };
      }),
      apiParcels,
      knownCodesCount: knownCodes.length,
      sync,
      syncedAt: new Date().toISOString(),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  if (!(await getAdminSessionUser())?.email) return NextResponse.json({ error: 'Sign in as an admin.' }, { status: 401 });
  try {
    const input = await request.json();
    if (input.action === 'settings') {
      if (typeof input.apiId !== 'string' || typeof input.enabled !== 'boolean' || (input.apiKey !== undefined && typeof input.apiKey !== 'string') || (input.sender !== undefined && typeof input.sender !== 'string')) throw new AmeexError('Invalid settings.');
      if (!/^\d{1,30}$/.test(input.apiId.trim()) || (input.apiKey && !/^[\x21-\x7e]{1,500}$/.test(input.apiKey))) throw new AmeexError('Enter a valid API ID and API key.');
      return NextResponse.json({ settings: await saveAndVerifySettings(input) });
    }
    if (input.action === 'details') {
      if (typeof input.orderId !== 'string' || typeof input.city !== 'string' || typeof input.comment !== 'string' || input.comment.length > 1000 || (input.sender !== undefined && typeof input.sender !== 'string')) throw new AmeexError('Invalid parcel details.');
      if (!(await cities()).some(city => city.id === input.city)) throw new AmeexError('Choose a city from Ameex.');
      saveParcelDetails(input.orderId, input.city, input.comment, input.sender || '');
      return NextResponse.json({ ok: true });
    }
    if (input.action === 'link') {
      if (typeof input.orderId !== 'string' || typeof input.code !== 'string' || !/^[A-Za-z0-9_-]{6,100}$/.test(input.code.trim())) throw new AmeexError('Enter a valid parcel code.');
      await linkParcel(input.orderId, input.code.trim());
      return NextResponse.json({ ok: true });
    }
    if (input.action === 'verifiedRetry') {
      if (typeof input.orderId !== 'string' || input.confirmedAbsent !== true) throw new AmeexError('First verify that no parcel exists for this order in Ameex.');
      allowVerifiedRetry(input.orderId);
      return NextResponse.json({ ok: true });
    }
    if (input.action === 'syncCodes') {
      if (typeof input.codes !== 'string') throw new AmeexError('Enter parcel codes to sync.');
      const parsedCodes: string[] = ([...new Set(input.codes.trim().split(/[\s,;]+/).filter(Boolean))] as string[]).filter(c => /^[A-Za-z0-9_-]{6,100}$/.test(c));
      if (!parsedCodes.length) throw new AmeexError('Enter at least one valid parcel code.');
      saveExternalParcelCodes(parsedCodes);
      const apiParcelsMap = await parcelsInfoForCodes(parsedCodes);
      if (Object.keys(apiParcelsMap).length > 0) {
        syncParcelsWithOrders(apiParcelsMap);
      }
      await trackingForCodes(parsedCodes, true);
      return NextResponse.json({
        ok: true,
        count: Object.keys(apiParcelsMap).length,
        parcels: Object.values(apiParcelsMap),
      });
    }
    if (['tracking', 'massTracking', 'massInfo'].includes(input.action)) {
      if (typeof input.codes !== 'string') throw new AmeexError('Enter parcel codes.');
      const codes = [...new Set(input.codes.trim().split(/[\s,;]+/).filter(Boolean))] as string[];
      if (!codes.length || codes.length > 100 || codes.some(code => !/^[A-Za-z0-9_-]{1,100}$/.test(code))) throw new AmeexError('Enter 1–100 valid parcel codes.');
      if (input.action === 'tracking' && codes.length !== 1) throw new AmeexError('Single tracking requires one code.');
      if (input.action !== 'massInfo') return NextResponse.json({ tracking: await trackingForCodes(codes, true) });
      const data = await requestAmeex(credentials(), 'Parcels/MassInfo', { codes: codes.join(',') });
      return NextResponse.json({ data });
    }
    throw new AmeexError('Unknown Ameex action.');
  } catch (error) { return failure(error); }
}

function failure(error: unknown) {
  return NextResponse.json({ error: error instanceof AmeexError ? error.message : 'Unable to complete the Ameex request.' }, { status: error instanceof AmeexError ? 400 : 500 });
}

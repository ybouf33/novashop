import { NextResponse } from 'next/server';
import { currentCustomer } from '@/lib/db/session';
import { listAddresses, createAddress, deleteAddress, setAddressDefault } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const customer = await currentCustomer();
  if (!customer) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const addresses = listAddresses(customer.id);
  return NextResponse.json({ addresses });
}

export async function POST(request: Request) {
  const customer = await currentCustomer();
  if (!customer) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  try {
    const body = await request.json();
    const { action, id, ...addressData } = body;

    if (action === 'delete') {
      deleteAddress(id, customer.id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'set-default') {
      setAddressDefault(id, customer.id);
      return NextResponse.json({ ok: true });
    }

    const newId = createAddress({
      ...addressData,
      customerId: customer.id,
      isDefault: addressData.isDefault || false
    });

    return NextResponse.json({ ok: true, id: newId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

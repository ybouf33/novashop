import { NextResponse } from 'next/server';
import { listAdminUsers, deleteAdminUser, getAdminUserByEmail } from '@/lib/db/queries';
import { getAdminSessionUser } from '@/lib/db/admin-session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const users = listAdminUsers();
    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const sessionUser = await getAdminSessionUser();
  if (!sessionUser || sessionUser.role !== 'Owner') {
    return NextResponse.json({ error: 'Forbidden: Only the Owner can delete team members.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));

  if (!id) {
    return NextResponse.json({ error: 'ID is required' }, { status: 400 });
  }

  const allUsers = listAdminUsers();
  const targetUser = allUsers.find((u) => u.id === id);
  if (targetUser && targetUser.email.toLowerCase() === sessionUser.email.toLowerCase()) {
    return NextResponse.json({ error: 'You cannot delete your own active owner account.' }, { status: 400 });
  }

  try {
    const ok = deleteAdminUser(id);
    return NextResponse.json({ ok });
  } catch {
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}



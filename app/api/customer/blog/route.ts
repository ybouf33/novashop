import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { listBlogPosts, customerForToken } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get('customer_session')?.value;
  const customer = customerForToken(token);

  if (!customer) {
    return NextResponse.json({ authenticated: false, posts: [] });
  }

  const posts = listBlogPosts({
    status: 'all',
    authorId: customer.id,
  });

  return NextResponse.json({ authenticated: true, posts });
}

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { listProductReviews, createProductReview, customerForToken, getProductBy } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = Number(id);
    if (!productId || isNaN(productId)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const reviews = listProductReviews(productId);
    return NextResponse.json({ reviews });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = Number(id);
    if (!productId || isNaN(productId)) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const body = await request.json();
    const { rating, title, reviewBody, authorName, authorEmail, productTitle } = body;

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5 stars' }, { status: 400 });
    }

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Review title is required' }, { status: 400 });
    }

    if (!reviewBody || !reviewBody.trim()) {
      return NextResponse.json({ error: 'Review description is required' }, { status: 400 });
    }

    // Check if customer is authenticated
    const cookieStore = await cookies();
    const token = cookieStore.get('customer_session')?.value;
    const customer = customerForToken(token);

    let finalAuthor = customer ? customer.name : (authorName || '').trim();
    let finalEmail = customer ? customer.email : (authorEmail || '').trim();

    if (!finalAuthor) {
      return NextResponse.json({ error: 'Please provide your name' }, { status: 400 });
    }

    if (!customer && (!finalEmail || !finalEmail.includes('@'))) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 });
    }

    const newReview = createProductReview({
      productId,
      productTitle: productTitle || '',
      authorName: finalAuthor,
      authorEmail: finalEmail,
      customerId: customer ? customer.id : null,
      rating: Number(rating),
      title: title.trim(),
      body: reviewBody.trim(),
      verifiedPurchase: !!customer,
    });

    const updatedProduct = getProductBy(String(productId));

    return NextResponse.json({
      ok: true,
      review: newReview,
      productRating: updatedProduct?.rating,
      productReviewsCount: updatedProduct?.reviews,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to submit review' }, { status: 500 });
  }
}

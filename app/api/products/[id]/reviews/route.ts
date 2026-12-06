import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  listProductReviews,
  createProductReview,
  customerForToken,
  getProductBy,
  hasCustomerPurchasedProduct,
  createAdminNotification,
} from '@/lib/db/queries';
import { notifyAdmin } from '@/lib/admin/notifications-stream';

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
    return NextResponse.json({ reviews }, { headers: { 'Cache-Control': 'no-store' } });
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

    const product = getProductBy(String(productId));
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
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

    const finalAuthor = customer ? customer.name : (authorName || '').trim();
    const finalEmail = customer ? customer.email : (authorEmail || '').trim();

    if (!finalAuthor) {
      return NextResponse.json({ error: 'Please provide your name' }, { status: 400 });
    }

    if (!customer && (!finalEmail || !finalEmail.includes('@'))) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 });
    }

    const verifiedPurchase = hasCustomerPurchasedProduct(
      productId,
      customer?.id ?? null,
      finalEmail
    );

    const newReview = createProductReview({
      productId,
      productTitle: productTitle || product.title,
      authorName: finalAuthor,
      authorEmail: finalEmail,
      customerId: customer ? customer.id : null,
      rating: Number(rating),
      title: title.trim(),
      body: reviewBody.trim(),
      verifiedPurchase,
    });

    try {
      const notificationData = {
        kind: 'review',
        title: newReview.status === 'pending' ? 'New Review Pending Approval' : 'New Product Review',
        body: `${finalAuthor} rated "${newReview.productTitle || product.title}" (${newReview.rating}/5): ${newReview.title}`,
        href: '/admin/reviews',
        at: new Date().toISOString(),
      };
      const notificationId = createAdminNotification(notificationData);
      notifyAdmin({
        ...notificationData,
        id: Number(notificationId),
        read: false,
      });
    } catch (err) {
      console.error('Failed to notify admin of new review:', err);
    }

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

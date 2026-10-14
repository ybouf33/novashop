import { trackingForOrders } from '@/lib/ameex/order-tracking';
import { NextResponse } from 'next/server';
import { createOrder, type OrderInput, createAdminNotification, createCustomerNotification, getCustomerByEmail, listOrders, getStoreSettings } from '@/lib/db/queries';
import { notifyAdmin } from '@/lib/admin/notifications-stream';
import { sendEmail } from '@/lib/mail';
import { formatCurrency } from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const orders = listOrders();
    const tracking = await trackingForOrders(orders, true);
    return NextResponse.json({ orders: orders.map(order => ({ ...order, ameexTracking: tracking.get(order.id) ? { ...tracking.get(order.id)!, events: tracking.get(order.id)!.events.map(event => ({ ...event, comment: '' })) } : undefined })) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to fetch orders.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OrderInput;

    if (!body.items?.length) {
      return NextResponse.json({ error: 'Cart is empty.' }, { status: 400 });
    }
    if (!body.customer?.email) {
      return NextResponse.json({ error: 'Customer email is required.' }, { status: 400 });
    }
    if (!body.customer?.phone) {
      return NextResponse.json({ error: 'Phone number is required.' }, { status: 400 });
    }

    const order = createOrder(body);
    const settings = getStoreSettings();
    const storeCurrency = settings?.currency || 'USD';
    const storeLocale = settings?.locale || 'en-US';
    const formattedTotal = formatCurrency(order.total, storeCurrency, storeLocale);

    // Create notification for admin
    const notificationData = {
      kind: 'order',
      title: 'New Order Received',
      body: `${order.customer.name} placed a new order ${order.id} for ${formattedTotal}.`,
      href: `/admin/orders/${order.id}`,
      at: new Date().toISOString(),
    };

    const notificationId = createAdminNotification(notificationData);

    // Trigger real-time notification with the actual DB ID
    notifyAdmin({
      ...notificationData,
      id: Number(notificationId),
      read: false
    });

    // Create notification for customer
    try {
      const dbCustomer = getCustomerByEmail(order.customer.email);
      if (dbCustomer) {
        createCustomerNotification({
          customerId: dbCustomer.id,
          kind: 'order',
          title: 'Order Placed Successfully',
          body: `Your order ${order.id} has been received and is being processed.`,
          href: `/profile/orders/${order.id}`,
          action: 'View Order',
          at: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error('Failed to create customer notification:', err);
    }

    // ------------------------------------------------ admin email notification
    try {
        const settings = getStoreSettings();
        if (settings?.emailNewOrderAdmin && settings.newOrderAdminRecipients.length > 0) {
            const formattedTotal = new Intl.NumberFormat('en-US', { style: 'currency', currency: settings.currency }).format(order.total);
            const baseUrl = settings.baseUrl || process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin;

            await Promise.all(settings.newOrderAdminRecipients.map(recipient =>
                sendEmail({
            purpose: 'orders',
                    to: recipient,
                    subject: `New Order: ${order.id}`,
                    body: `A new order has been placed on ${settings.storeName}.\n\nOrder ID: ${order.id}\nCustomer: ${order.customer.name}\nTotal: ${formattedTotal}\n\nView details: ${baseUrl}/admin/orders/${order.id}`,
                    html: `
                        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #334155; border: 1px solid #e2e8f0; border-radius: 12px;">
                            <h2 style="color: #7c3aed; margin-top: 0;">New Order Received</h2>
                            <p style="font-size: 16px;">A new order was just placed on <strong>${settings.storeName}</strong>.</p>

                            <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                                <table style="width: 100%; border-collapse: collapse;">
                                    <tr>
                                        <td style="padding: 5px 0; color: #64748b; font-size: 13px; text-transform: uppercase; font-weight: bold;">Order ID</td>
                                        <td style="padding: 5px 0; color: #0f172a; font-weight: bold; text-align: right;">${order.id}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 5px 0; color: #64748b; font-size: 13px; text-transform: uppercase; font-weight: bold;">Customer</td>
                                        <td style="padding: 5px 0; color: #0f172a; font-weight: bold; text-align: right;">${order.customer.name}</td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 5px 0; color: #64748b; font-size: 13px; text-transform: uppercase; font-weight: bold;">Total Amount</td>
                                        <td style="padding: 5px 0; color: #7c3aed; font-weight: 800; font-size: 18px; text-align: right;">${formattedTotal}</td>
                                    </tr>
                                </table>
                            </div>

                            <div style="text-align: center; margin-top: 30px;">
                                <a href="${baseUrl}/admin/orders/${order.id}"
                                   style="background-color: #7c3aed; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
                                   Manage Order
                                </a>
                            </div>
                        </div>
                    `
                })
            ));
        }
    } catch (err) {
        console.error('Failed to send admin order emails:', err);
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (err: any) {
    console.error('Order creation failed:', err);
    return NextResponse.json({ error: err.message || 'Failed to place order.' }, { status: 500 });
  }
}

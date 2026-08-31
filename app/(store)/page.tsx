import { HomeMarketing } from '@/components/home/HomeMarketing';
import { HomeDashboard } from '@/components/home/HomeDashboard';
import { currentCustomer } from '@/lib/auth-guard';
import { listPromoCards } from '@/lib/db/queries';
import { getLocaleFromServer } from '@/lib/i18n/server';

/**
 * The home page has two faces.
 *
 * A guest gets the marketing landing page. A signed-in shopper gets the shop
 * dashboard — sidebar, personalised feed and live cart rail. The choice happens
 * here on the server, against the session cookie, so a guest never receives the
 * dashboard HTML and there is no signed-in flash on first paint.
 */
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const customer = await currentCustomer();
  const locale = await getLocaleFromServer();

  // Fetch active promo cards from the database
  const promoCards = listPromoCards({ locale });

  return customer ? (
    <HomeDashboard promoCards={promoCards} />
  ) : (
    <HomeMarketing promoCards={promoCards} />
  );
}

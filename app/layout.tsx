import { ThemeProvider } from '@/context/ThemeContext';
import type { Metadata, Viewport } from 'next';
import { Cairo, Inter } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  variable: '--font-cairo',
  weight: ['300', '400', '500', '600', '700', '800', '900'],
});
import { WishlistProvider } from '@/context/WishlistContext';
import { AdminSettingsProvider } from '@/context/AdminSettingsContext';
import { StoreSettingsProvider } from '@/context/StoreSettingsContext';
import { CustomerAuthProvider } from '@/context/CustomerAuthContext';
import { LocaleProvider } from '@/context/LocaleContext';
import { ShopProvider } from '@/context/ShopContext';
import { SiteScripts } from '@/components/shared/SiteScripts';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { AuthTransitionOverlay } from '@/components/auth/AuthTransitionOverlay';
import { getStoreSettings } from '@/lib/db/queries';
import { setFormatSettings } from '@/lib/format';
import { MaintenanceGuard } from '@/components/shared/MaintenanceGuard';
import { getServerLocale } from '@/lib/i18n/server';
import { IosMotionProvider } from '@/components/motion/IosMotion';

export async function generateMetadata(): Promise<Metadata> {
  const settings = getStoreSettings();
  const storeName = settings?.storeName || 'VegasTech';
  const tagline = settings?.tagline || 'Everything you need, delivered fast';

  if (settings) {
    setFormatSettings(settings.currency, settings.locale);
  }

  const title = settings?.seoTitle?.trim() || `${storeName} - ${tagline}`;
  const description = settings?.seoDescription?.trim() || `${storeName} shipping from ${storeName}.`;
  const logo = settings?.logoUrl || '/favicon.ico';

  return {
    title,
    description,
    icons: {
      icon: logo,
      shortcut: logo,
      apple: logo,
    },
    openGraph: {
      title,
      description,
      type: 'website',
      images: settings?.logoUrl ? [{ url: settings.logoUrl }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: settings?.logoUrl ? [settings.logoUrl] : undefined,
    },
  };
}

/**
 * `viewportFit: 'cover'` is what makes `env(safe-area-inset-*)` resolve to real
 * values on notched phones — the bottom tab bar depends on it.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#7c3aed',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = getStoreSettings();
  const locale = await getServerLocale();

  if (settings) {
    setFormatSettings(settings.currency, settings.locale);
  }

  return (
    // The attributes match the visitor's resolved locale right away (Arabic on
    // a first visit), and `suppressHydrationWarning` covers the client swap.
    <html
      lang={locale}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className={`h-full scroll-smooth ${inter.variable} ${cairo.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('store-theme');document.documentElement.dataset.storeTheme=location.pathname.startsWith('/admin')?'light':(t==='dark'||t==='light'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}})();` }} />
        {settings?.logoUrl ? (
          <>
            <link rel="icon" href={settings.logoUrl} key="favicon" />
            <link rel="shortcut icon" href={settings.logoUrl} key="shortcut-icon" />
            <link rel="apple-touch-icon" href={settings.logoUrl} key="apple-icon" />
          </>
        ) : null}
      </head>
      <body className="min-h-full bg-white text-slate-900 antialiased flex flex-col font-sans selection:bg-purple-500 selection:text-white" suppressHydrationWarning>
        <ThemeProvider><StoreSettingsProvider initialSettings={settings || undefined}>
          <AdminSettingsProvider>
            <LocaleProvider initialLocale={locale}>
              <CustomerAuthProvider>
                <AuthTransitionOverlay />
                <ShopProvider>
                  <ToastProvider>
                    <WishlistProvider>
                      <IosMotionProvider>
                        <MaintenanceGuard>
                          {children}
                        </MaintenanceGuard>
                      </IosMotionProvider>
                      {/* Mounted once here so every storefront route gets it; it hides
                          itself on `/admin` and above the `lg` breakpoint. */}
                      <MobileTabBar />
                    </WishlistProvider>
                  </ToastProvider>
                </ShopProvider>
              </CustomerAuthProvider>
            </LocaleProvider>
            <SiteScripts />
          </AdminSettingsProvider>
        </StoreSettingsProvider></ThemeProvider>
      </body>
    </html>
  );
}

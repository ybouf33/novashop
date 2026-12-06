'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Footer } from '../../components/layout/Footer';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { PageLoadingSkeleton } from '../../components/ui/PageLoadingSkeleton';
import {
  IosPageTransition,
  IosScrollProgress,
  IosScrollToTop,
} from '@/components/motion/IosMotion';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '';
  const { user, isLoading, isSigningOut, isSigningIn } = useCustomerAuth();

  // Show loading skeleton during initial auth check or while transitioning (sign-in/out)
  if (isLoading || isSigningOut || isSigningIn) {
    return <PageLoadingSkeleton />;
  }

  const isHome = pathname === '/';
  const isMarketingHome = isHome && !user;

  // Paths that should not have the main sidebar (Informational pages)
  const infoPaths = [
    '/about', '/blog', '/careers', '/help', '/privacy',
    '/returns', '/shipping', '/terms', '/track', '/stores', '/contact'
  ];
  const isInfoPage = infoPaths.some(p => pathname === p || pathname.startsWith(`${p}/`));

  // Product detail pages should not show the sidebar
  const isProductDetail = pathname.startsWith('/products/') && pathname !== '/products';

  const isCheckout = pathname === '/checkout';
  const isOrderConfirmation = pathname === '/order-confirmation';
  const isMinimal = isCheckout || isOrderConfirmation;

  // If it's the guest home page or info page, they handle their own Navbar/Footer for now
  // to avoid complex refactoring of those specialized components.
  if (isMarketingHome || isInfoPage) {
    return <>{children}</>;
  }

  // Common shell for the rest of the store
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <IosScrollProgress />
      <Navbar minimal={isMinimal} />

      <div className="flex flex-1 max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8">
        {/* Only show Sidebar if it's not a product detail, checkout or confirmation page */}
        {!isProductDetail && !isMinimal && <Sidebar />}

        {/* main gets padding-left if Sidebar is present */}
        <main className={`flex-1 min-w-0 py-5 sm:py-8 ${(!isProductDetail && !isMinimal) ? 'lg:ps-8' : ''}`}>
          <IosPageTransition>{children}</IosPageTransition>
        </main>
      </div>

      <Footer />
      <IosScrollToTop />
    </div>
  );
}

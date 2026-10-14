'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  MessageCircle,
  Send,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  ChevronDown,
  Linkedin,
  Music2,
  Pin,
  Ghost,
} from 'lucide-react';
import { PaymentMarks } from '@/components/shared/PaymentMarks';
import { AppComingSoonModal } from '@/components/ui/AppComingSoonModal';
import { useStoreSettings } from '@/context/StoreSettingsContext';
import { useT } from '@/context/LocaleContext';
import { validSocialUrl } from '@/lib/social-links';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

/** Map platform names (lowercase) to Lucide icons */
const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  facebook: Facebook,
  whatsapp: MessageCircle,
  telegram: Send,
  twitter: Twitter,
  x: Twitter,
  instagram: Instagram,
  youtube: Youtube,
  linkedin: Linkedin,
  tiktok: Music2,
  pinterest: Pin,
  snapchat: Ghost,
};

interface FooterLink {
  label: string;
  href: string;
}

function FooterSection({ title, links, isMobile }: { title: string; links: FooterLink[]; isMobile: boolean }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!isMobile) {
    return (
      <div className="lg:col-span-2 space-y-3">
        <h4 className="text-sm font-bold text-slate-900 tracking-tight uppercase">
          {title}
        </h4>
        <ul className="space-y-2.5 text-xs font-medium text-slate-400">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="hover:text-purple-600 transition-colors whitespace-nowrap">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="border-b border-slate-50 last:border-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-4 text-left"
      >
        <span className="text-[13px] font-bold text-slate-900 tracking-tight uppercase">{title}</span>
        <ChevronDown className={cn('w-4 h-4 text-slate-400 transition-transform duration-200', isOpen && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <ul className="space-y-3 pb-5 text-[13px] font-medium text-slate-500">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="block hover:text-purple-600 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Footer() {
  const t = useT();
  const { settings } = useStoreSettings();
  const [appModalPlatform, setAppModalPlatform] = useState<'ios' | 'android' | null>(null);

  /** Active social links from admin settings */
  const activeSocials = (settings.socialLinks || []).filter((s) => validSocialUrl(s.url) && s.platform);

  const shopLinks = [
    { label: t('nav.products'), href: '/products' },
    { label: t('nav.newArrivals'), href: '/new-arrivals' },
    { label: t('nav.bestSellers'), href: '/best-sellers' },
    { label: t('nav.deals'), href: '/deals' },
    { label: t('nav.categories'), href: '/categories' },
    { label: t('nav.giftCards'), href: '/gift-cards' },
  ];

  const serviceLinks = [
    { label: t('footer.helpCenter'), href: '/help' },
    { label: t('footer.shippingInfo'), href: '/shipping' },
    { label: t('footer.returns'), href: '/returns' },
    { label: t('footer.trackOrder'), href: '/track' },
    { label: t('nav.bag'), href: '/bag' },
  ];

  const aboutLinks = [
    { label: `${t('footer.about')} ${settings.storeName}`, href: '/about' },
    { label: t('footer.careers'), href: '/careers' },
    { label: t('footer.privacy'), href: '/privacy' },
    { label: t('footer.terms'), href: '/terms' },
    { label: t('nav.blog'), href: '/blog' },
  ];

  return (
    <footer className="bg-white text-slate-500 border-t border-slate-100 pt-10 sm:pt-16 pb-24 sm:pb-12 font-sans">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">

        {/* Mobile Accordions / Desktop Columns */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-0 lg:gap-10 pb-12">

          {/* Brand Info - Centered on mobile */}
          <div className="lg:col-span-4 space-y-4 mb-10 lg:mb-0 flex flex-col items-center lg:items-start text-center lg:text-left">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.storeName}
                  className="h-10 w-auto max-w-[180px] object-contain group-hover:opacity-90 transition-opacity duration-300"
                />
              ) : (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white shadow-lg shadow-purple-200 group-hover:scale-110 transition-transform duration-300">
                    <ShoppingBag className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <span className="text-xl font-black tracking-tighter text-slate-900 uppercase italic">
                    {settings.storeName}<span className="text-purple-600">.</span>
                  </span>
                </>
              )}
            </Link>

            <p className="text-sm text-slate-400 font-medium leading-relaxed max-w-sm">
              {settings.tagline}
            </p>

            {activeSocials.length > 0 && (
              <div className="flex items-center gap-5 pt-1 flex-wrap">
                {activeSocials.map((social, index) => {
                  const key = social.platform.toLowerCase();
                  const Icon = SOCIAL_ICONS[key] || ShoppingBag;
                  return (
                    <a
                      key={`${social.platform}-${index}`}
                      href={social.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={social.platform}
                      title={social.platform}
                      className="text-slate-300 hover:text-purple-600 transition-all duration-300 hover:-translate-y-1"
                    >
                      <Icon className="w-5 h-5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop visible links / Mobile accordions */}
          <div className="hidden lg:contents">
            <FooterSection title={t('footer.shop')} links={shopLinks} isMobile={false} />
            <FooterSection title={t('footer.customerService')} links={serviceLinks} isMobile={false} />
            <FooterSection title={t('footer.about')} links={aboutLinks} isMobile={false} />
          </div>

          <div className="lg:hidden mb-8 border-t border-slate-50">
            <FooterSection title={t('footer.shop')} links={shopLinks} isMobile={true} />
            <FooterSection title={t('footer.customerService')} links={serviceLinks} isMobile={true} />
            <FooterSection title={t('footer.about')} links={aboutLinks} isMobile={true} />
          </div>

          {/* Download App - Always visible but styled for mobile */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 tracking-tight uppercase">
              {t('home.appTitle')}
            </h4>
            <div className="flex sm:flex-col gap-3 pt-1">
              {/* App Store Badge */}
              <button
                type="button"
                onClick={() => setAppModalPlatform('ios')}
                className="flex-1 lg:w-full flex items-center gap-2.5 px-4 py-2.5 bg-slate-900 text-white rounded-xl hover:bg-black transition-all text-left shadow-sm active:scale-95 cursor-pointer"
              >
                <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.13c.64-.78 1.08-1.85.96-2.93-.93.04-2.07.62-2.74 1.4-.6.7-1.12 1.81-.98 2.87 1.05.08 2.12-.56 2.76-1.34z" />
                </svg>
                <div className="leading-tight hidden sm:block">
                  <span className="text-[8px] block text-slate-400 font-bold uppercase tracking-wider">{t('home.appStorePrefix')}</span>
                  <span className="text-[12px] font-black tracking-tight">App Store</span>
                </div>
                <span className="sm:hidden text-xs font-bold">App Store</span>
              </button>

              {/* Google Play Badge */}
              <button
                type="button"
                onClick={() => setAppModalPlatform('android')}
                className="flex-1 lg:w-full flex items-center gap-2.5 px-4 py-2.5 bg-slate-900 text-white rounded-xl hover:bg-black transition-all text-left shadow-sm active:scale-95 cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M3 20.5v-17c0-.55.33-1.03.84-1.24L14.25 12 3.84 21.74c-.51-.21-.84-.69-.84-1.24zm12.67-7.09L6.5 2.58l11.17 6.44c.48.28.83.74.83 1.28 0 .54-.35 1-.83 1.28l-2 1.15z" />
                </svg>
                <div className="leading-tight hidden sm:block">
                  <span className="text-[8px] block text-slate-400 font-bold uppercase tracking-wider">{t('home.googlePlayPrefix')}</span>
                  <span className="text-[12px] font-black tracking-tight">Google Play</span>
                </div>
                <span className="sm:hidden text-xs font-bold">Google Play</span>
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Clean Payment Logos */}
        <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-slate-400 font-medium">
          <div className="flex flex-col items-center sm:items-start gap-1">
            <p className="font-bold text-slate-500">{t('footer.rights', { year: 2026 })}</p>
            <p className="text-[10px] opacity-70 tracking-wide uppercase">{settings.storeName}</p>
          </div>

          {/* Authentic Payment Logos */}
          <div className="scale-110 sm:scale-100">
            <PaymentMarks />
          </div>
        </div>

      </div>

      <AppComingSoonModal
        isOpen={appModalPlatform !== null}
        onClose={() => setAppModalPlatform(null)}
        platform={appModalPlatform}
      />
    </footer>
  );
}

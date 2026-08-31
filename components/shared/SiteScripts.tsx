'use client';

/**
 * Renders the third-party tags configured in the admin panel. Mounted once from
 * `app/layout.tsx`, so it applies to every storefront page.
 *
 * Two mechanisms are used deliberately:
 *  - `next/script` for known providers, so Next controls load order.
 *  - direct DOM insertion for verification `<meta>` tags and the free-form
 *    custom code blocks, because those must land in `document.head` verbatim
 *    and `innerHTML`-parsed `<script>` elements never execute on their own.
 *
 * Nothing is injected on `/admin` routes — you don't want to pollute your own
 * analytics while editing the store.
 */

import React, { useEffect } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useAdminSettings } from '@/context/AdminSettingsContext';

interface MetaPair {
  name: string;
  content: string;
}

/** Appends `<meta name content>` to `<head>`, removing them on change/unmount. */
function useMetaTags(pairs: MetaPair[]) {
  // Serialised so the effect re-runs on value changes, not array identity.
  const serialized = JSON.stringify(pairs);

  useEffect(() => {
    const list: MetaPair[] = JSON.parse(serialized);
    const created = list
      .filter((pair) => pair.name.trim())
      .map((pair) => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', pair.name.trim());
        meta.setAttribute('content', pair.content.trim());
        meta.setAttribute('data-novashop', 'verification');
        document.head.appendChild(meta);
        return meta;
      });
    return () => created.forEach((meta) => meta.remove());
  }, [serialized]);
}

/** `innerHTML` never executes scripts, so rebuild the element to run it. */
function reviveScript(original: HTMLScriptElement) {
  const script = document.createElement('script');
  Array.from(original.attributes).forEach((attr) => script.setAttribute(attr.name, attr.value));
  script.text = original.text;
  return script;
}

/** Parses a raw HTML block and appends it to `<head>` or the end of `<body>`. */
function useInjectedHtml(html: string, target: 'head' | 'body') {
  useEffect(() => {
    const source = html.trim();
    if (!source) return;

    const template = document.createElement('template');
    template.innerHTML = source;

    const parent = target === 'head' ? document.head : document.body;
    const inserted = Array.from(template.content.childNodes).map((node) => {
      const clone =
        node.nodeName === 'SCRIPT'
          ? reviveScript(node as HTMLScriptElement)
          : (node.cloneNode(true) as ChildNode);
      if (clone instanceof Element) clone.setAttribute('data-novashop', `custom-${target}`);
      parent.appendChild(clone);
      return clone;
    });

    return () => inserted.forEach((node) => node.remove());
  }, [html, target]);
}

export function SiteScripts() {
  const { settings, isHydrated } = useAdminSettings();
  const pathname = usePathname();

  const isAdminRoute = pathname?.startsWith('/admin') ?? false;
  const active = isHydrated && !isAdminRoute;

  const metaPairs: MetaPair[] = active
    ? [
        { name: 'google-site-verification', content: settings.gscToken },
        { name: 'msvalidate.01', content: settings.bingVerify },
        { name: 'facebook-domain-verification', content: settings.facebookDomainVerify },
        ...settings.verificationTags.map((tag) => ({ name: tag.name, content: tag.content })),
      ].filter((pair) => pair.content.trim())
    : [];

  // Hooks must run unconditionally; the values above are already gated.
  useMetaTags(metaPairs);
  useInjectedHtml(active ? settings.customHead : '', 'head');
  useInjectedHtml(active ? settings.customBodyEnd : '', 'body');

  if (!active) return null;

  const ga4 = settings.ga4.trim();
  const gtm = settings.gtm.trim();
  const adsense = settings.adsense.trim();
  const recaptcha = settings.recaptchaSiteKey.trim();
  const metaPixel = settings.metaPixel.trim();
  const tiktok = settings.tiktokPixel.trim();
  const pinterest = settings.pinterestTag.trim();
  const snap = settings.snapPixel.trim();
  const clarity = settings.clarity.trim();
  const hotjar = settings.hotjar.trim();
  const plausible = settings.plausibleDomain.trim();
  const chatId = settings.chatAppId.trim();

  return (
    <>
      {ga4 && (
        <>
          <Script
            key={`ga4-src-${ga4}`}
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`}
            strategy="afterInteractive"
          />
          <Script id={`ga4-init-${ga4}`} strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${ga4}');`}
          </Script>
        </>
      )}

      {gtm && (
        <Script id={`gtm-${gtm}`} strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtm}');`}
        </Script>
      )}

      {adsense && (
        <>
          <Script
            key={`adsense-${adsense}`}
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsense}`}
            strategy="afterInteractive"
            crossOrigin="anonymous"
          />
          {settings.adsenseAutoAds && (
            <Script id={`adsense-auto-${adsense}`} strategy="afterInteractive">
              {`(adsbygoogle = window.adsbygoogle || []).push({google_ad_client: '${adsense}', enable_page_level_ads: true});`}
            </Script>
          )}
        </>
      )}

      {recaptcha && (
        <Script
          key={`recaptcha-${recaptcha}`}
          src={`https://www.google.com/recaptcha/api.js?render=${recaptcha}`}
          strategy="afterInteractive"
        />
      )}

      {metaPixel && (
        <Script id={`meta-pixel-${metaPixel}`} strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${metaPixel}');
fbq('track', 'PageView');`}
        </Script>
      )}

      {tiktok && (
        <Script id={`tiktok-pixel-${tiktok}`} strategy="afterInteractive">
          {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];
ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};
ttq._i[e]=[];ttq._i[e]._u=r;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};
var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=r+"?sdkid="+e+"&lib="+t;
var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
ttq.load('${tiktok}');ttq.page();}(window,document,'ttq');`}
        </Script>
      )}

      {pinterest && (
        <Script id={`pinterest-${pinterest}`} strategy="afterInteractive">
          {`!function(e){if(!window.pintrk){window.pintrk=function(){window.pintrk.queue.push(Array.prototype.slice.call(arguments))};
var n=window.pintrk;n.queue=[],n.version="3.0";var t=document.createElement("script");t.async=!0,t.src=e;
var r=document.getElementsByTagName("script")[0];r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");
pintrk('load','${pinterest}');pintrk('page');`}
        </Script>
      )}

      {snap && (
        <Script id={`snap-${snap}`} strategy="afterInteractive">
          {`(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};
a.queue=[];var s='script';var r=t.createElement(s);r.async=!0;r.src=n;
var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u)})(window,document,'https://sc-static.net/scevent.min.js');
snaptr('init','${snap}');snaptr('track','PAGE_VIEW');`}
        </Script>
      )}

      {clarity && (
        <Script id={`clarity-${clarity}`} strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,'clarity','script','${clarity}');`}
        </Script>
      )}

      {hotjar && (
        <Script id={`hotjar-${hotjar}`} strategy="afterInteractive">
          {`(function(h,o,t,j,a,r){h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};
h._hjSettings={hjid:${JSON.stringify(hotjar)},hjsv:6};a=o.getElementsByTagName('head')[0];
r=o.createElement('script');r.async=1;r.src=t+h._hjSettings.hjid+j;a.appendChild(r);
})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`}
        </Script>
      )}

      {plausible && (
        <Script
          key={`plausible-${plausible}`}
          src="https://plausible.io/js/script.js"
          data-domain={plausible}
          strategy="afterInteractive"
          defer
        />
      )}

      {settings.chatProvider === 'intercom' && chatId && (
        <Script id={`intercom-${chatId}`} strategy="lazyOnload">
          {`window.intercomSettings={app_id:'${chatId}'};
(function(){var w=window;var ic=w.Intercom;if(typeof ic==="function"){ic('reattach_activator');ic('update',w.intercomSettings);}
else{var d=document;var i=function(){i.c(arguments)};i.q=[];i.c=function(args){i.q.push(args)};w.Intercom=i;
var l=function(){var s=d.createElement('script');s.type='text/javascript';s.async=true;
s.src='https://widget.intercom.io/widget/${chatId}';var x=d.getElementsByTagName('script')[0];
x.parentNode.insertBefore(s,x);};l();}})();`}
        </Script>
      )}

      {settings.chatProvider === 'crisp' && chatId && (
        <Script id={`crisp-${chatId}`} strategy="lazyOnload">
          {`window.$crisp=[];window.CRISP_WEBSITE_ID='${chatId}';
(function(){var d=document;var s=d.createElement('script');s.src='https://client.crisp.chat/l.js';
s.async=1;d.getElementsByTagName('head')[0].appendChild(s);})();`}
        </Script>
      )}

      {settings.chatProvider === 'tawk' && chatId && (
        <Script id={`tawk-${chatId}`} strategy="lazyOnload">
          {`var Tawk_API=Tawk_API||{},Tawk_LoadStart=new Date();
(function(){var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
s1.async=true;s1.src='https://embed.tawk.to/${chatId}';s1.charset='UTF-8';
s1.setAttribute('crossorigin','*');s0.parentNode.insertBefore(s1,s0);})();`}
        </Script>
      )}
    </>
  );
}

export default SiteScripts;

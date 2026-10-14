/**
 * Editorial content for the informational pages (help, shipping, returns,
 * careers, legal, blog). Kept in one module so the storefront pages and the
 * admin panel's content screens read from the same source rather than each
 * hard-coding their own copy.
 */

/* ------------------------------------------------------------------ help -- */

export interface HelpTopic {
  id: string;
  label: string;
  /** Lucide icon name, resolved by the page so this module stays JSX-free. */
  icon: 'package' | 'truck' | 'rotate' | 'credit-card' | 'user' | 'tag';
  faqs: { question: string; answer: string }[];
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'orders',
    label: 'Orders',
    icon: 'package',
    faqs: [
      {
        question: 'How do I know my order went through?',
        answer:
          'You will see a confirmation screen with your order number immediately, and a confirmation email within about five minutes. If neither arrives, check My Orders — if the order is not listed there, it was not placed and you have not been charged.',
      },
      {
        question: 'Can I change or cancel an order after placing it?',
        answer:
          'Yes, while the order is still Processing. Open the order from My Orders and use Cancel order. Once a courier has scanned the parcel the status moves to Shipped and it can no longer be changed — you would need to return it instead.',
      },
      {
        question: 'Can I add an item to an order I already placed?',
        answer:
          'Items cannot be added to an existing order. Place a second order and, if both are still Processing, contact us and we will ship them together and refund the duplicate delivery fee.',
      },
      {
        question: 'Why was an item missing from my delivery?',
        answer:
          'Orders with items from different warehouses ship in separate parcels, and each gets its own tracking number. Check the order detail page — if a second parcel is listed, it is on its way. If not, report it within 14 days and we will resend or refund.',
      },
    ],
  },
  {
    id: 'shipping',
    label: 'Shipping',
    icon: 'truck',
    faqs: [
      {
        question: 'When will my order ship?',
        answer:
          'Orders placed before 2pm on a business day are picked and dispatched the same day. Orders placed after that, or at a weekend, go out on the next business day.',
      },
      {
        question: 'Do you ship internationally?',
        answer:
          'We ship to 42 countries. Duties and import taxes are calculated at checkout for most destinations, so the price you pay is the final price. See the Shipping Info page for the full zone list.',
      },
      {
        question: 'My tracking has not updated in two days. Is it lost?',
        answer:
          'Tracking usually goes quiet while a parcel is in transit between sorting hubs, especially on international routes. If there is no movement for five business days, contact us and we will open a case with the carrier.',
      },
    ],
  },
  {
    id: 'returns',
    label: 'Returns',
    icon: 'rotate',
    faqs: [
      {
        question: 'How long do I have to return something?',
        answer:
          '30 days from delivery for a refund, 60 days for an exchange. Items must be unworn, unwashed and in their original packaging with tags attached.',
      },
      {
        question: 'Who pays for return shipping?',
        answer:
          'We do, on domestic returns — your return label is free from the returns portal. For international returns the label cost is deducted from your refund unless the item arrived damaged or incorrect.',
      },
      {
        question: 'When will I see my refund?',
        answer:
          'We refund within two business days of the parcel arriving at our warehouse. Your bank then takes three to five business days to post it, so allow up to a week in total.',
      },
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    icon: 'credit-card',
    faqs: [
      {
        question: 'Which payment methods do you accept?',
        answer:
          'Visa, Mastercard, American Express, PayPal, Apple Pay, Google Pay and VegasTech gift cards. Card details are handled by our payment processor — they never reach our servers.',
      },
      {
        question: 'Why is there a pending charge for an order I cancelled?',
        answer:
          'Cancelling releases the authorisation rather than reversing a completed charge. The pending amount disappears from your statement within three to five business days without any money moving.',
      },
      {
        question: 'Can I pay in instalments?',
        answer:
          'Yes, on orders over $75, via the instalment option at checkout. It runs a soft credit check that does not affect your score.',
      },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    icon: 'user',
    faqs: [
      {
        question: 'I did not get the password reset email.',
        answer:
          'Check your spam folder first, then confirm you are using the address the account was created with. Reset links expire after 30 minutes — request a fresh one if the old link errors.',
      },
      {
        question: 'How do I delete my account?',
        answer:
          'Email privacy@novashop.example from your account address. We delete personal data within 30 days, though order records are retained for seven years where tax law requires it.',
      },
    ],
  },
  {
    id: 'promotions',
    label: 'Promotions',
    icon: 'tag',
    faqs: [
      {
        question: 'My discount code was rejected.',
        answer:
          'Codes are case-sensitive, usually single-use, and often exclude items that are already discounted. The Coupons page shows which of your codes are still valid and what they apply to.',
      },
      {
        question: 'Can I use two codes on one order?',
        answer:
          'One promotional code per order, but a gift card can always be combined with a code.',
      },
    ],
  },
];

/* -------------------------------------------------------------- shipping -- */

export interface ShippingMethod {
  name: string;
  speed: string;
  cost: string;
  note: string;
}

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    name: 'Standard',
    speed: '3–5 business days',
    cost: 'Free over $50, otherwise $4.99',
    note: 'Tracked, delivered by our local courier partner.',
  },
  {
    name: 'Express',
    speed: '1–2 business days',
    cost: '$9.99',
    note: 'Order before 2pm for same-day dispatch.',
  },
  {
    name: 'Next day',
    speed: 'Next business day by 6pm',
    cost: '$14.99',
    note: 'Domestic metro addresses only. Cut-off is 12pm.',
  },
  {
    name: 'Click & collect',
    speed: '2–4 hours',
    cost: 'Free',
    note: 'Collect from any of our stores. We hold parcels for 10 days.',
  },
];

export interface ShippingZone {
  zone: string;
  countries: string;
  time: string;
  from: string;
}

export const SHIPPING_ZONES: ShippingZone[] = [
  { zone: 'Zone 1 — Domestic', countries: 'Indonesia', time: '1–5 business days', from: 'Free over $50' },
  { zone: 'Zone 2 — Southeast Asia', countries: 'Singapore, Malaysia, Thailand, Vietnam, Philippines', time: '3–7 business days', from: '$7.99' },
  { zone: 'Zone 3 — Asia Pacific', countries: 'Japan, South Korea, Australia, New Zealand, India', time: '5–9 business days', from: '$12.99' },
  { zone: 'Zone 4 — Europe & UK', countries: '27 EU countries, United Kingdom, Switzerland, Norway', time: '6–11 business days', from: '$16.99' },
  { zone: 'Zone 5 — Americas', countries: 'United States, Canada, Mexico, Brazil', time: '7–12 business days', from: '$18.99' },
  { zone: 'Zone 6 — Middle East & Africa', countries: 'UAE, Saudi Arabia, Qatar, South Africa, Kenya', time: '8–14 business days', from: '$21.99' },
];

/* --------------------------------------------------------------- returns -- */

export const RETURN_STEPS = [
  {
    title: 'Start the return',
    body: 'Open My Orders, pick the order, and choose Return items. Select what you are sending back and tell us why — it takes about a minute.',
  },
  {
    title: 'Print your label',
    body: 'We email a prepaid label straight away. No printer? Choose the QR code option and the drop-off point will print it for you.',
  },
  {
    title: 'Pack and drop off',
    body: 'Reuse the original box if you can. Attach the label, cover the old one, and drop it at any partner point or book a free pickup.',
  },
  {
    title: 'Get your refund',
    body: 'We inspect and refund within two business days of arrival, to your original payment method. You get an email at each step.',
  },
];

export const RETURN_ELIGIBILITY = {
  yes: [
    'Unworn clothing and footwear with tags attached, in original packaging',
    'Electronics in a factory-sealed box, or opened but complete and undamaged',
    'Bags and accessories showing no signs of use',
    'Anything that arrived damaged, faulty or not as described — always returnable',
  ],
  no: [
    'Opened beauty, skincare and fragrance, for hygiene reasons',
    'Pierced jewellery and earrings once the seal is broken',
    'Underwear and swimwear without the hygiene seal intact',
    'Gift cards, digital codes and personalised or engraved items',
    'Anything delivered more than 30 days ago',
  ],
};

/* --------------------------------------------------------------- careers -- */

export interface JobOpening {
  id: string;
  title: string;
  team: 'Engineering' | 'Design' | 'Operations' | 'Marketing' | 'Support';
  location: string;
  type: 'Full-time' | 'Contract' | 'Internship';
  remote: boolean;
  summary: string;
}

export const JOB_OPENINGS: JobOpening[] = [
  { id: 'senior-frontend', title: 'Senior Frontend Engineer', team: 'Engineering', location: 'Jakarta', type: 'Full-time', remote: true, summary: 'Own the storefront experience end to end — performance, accessibility and the design system that every page is built from.' },
  { id: 'platform-engineer', title: 'Platform Engineer', team: 'Engineering', location: 'Jakarta', type: 'Full-time', remote: true, summary: 'Keep checkout fast and available on peak sale days, and make deploys boring.' },
  { id: 'mobile-engineer', title: 'Mobile Engineer (React Native)', team: 'Engineering', location: 'Bandung', type: 'Full-time', remote: false, summary: 'Take the VegasTech app from a good web wrapper to something that feels genuinely native.' },
  { id: 'product-designer', title: 'Product Designer', team: 'Design', location: 'Jakarta', type: 'Full-time', remote: true, summary: 'Shape flows that shoppers move through thousands of times a day, and prove the improvement with data.' },
  { id: 'brand-designer', title: 'Brand & Motion Designer', team: 'Design', location: 'Remote', type: 'Contract', remote: true, summary: 'Give campaigns a look that still feels like VegasTech six months later.' },
  { id: 'warehouse-lead', title: 'Warehouse Operations Lead', team: 'Operations', location: 'Surabaya', type: 'Full-time', remote: false, summary: 'Run a shift of 30 people and hold same-day dispatch above 98%.' },
  { id: 'supply-analyst', title: 'Supply Chain Analyst', team: 'Operations', location: 'Jakarta', type: 'Full-time', remote: false, summary: 'Forecast demand well enough that we stop selling out of the things people actually want.' },
  { id: 'lifecycle-marketer', title: 'Lifecycle Marketing Manager', team: 'Marketing', location: 'Jakarta', type: 'Full-time', remote: true, summary: 'Own email and push from welcome series to win-back, and be honest about what is not working.' },
  { id: 'seo-lead', title: 'SEO & Content Lead', team: 'Marketing', location: 'Remote', type: 'Full-time', remote: true, summary: 'Grow non-paid traffic on category and editorial pages without publishing filler.' },
  { id: 'support-specialist', title: 'Customer Support Specialist', team: 'Support', location: 'Jakarta', type: 'Full-time', remote: true, summary: 'Resolve the hard tickets and feed what you learn back to the teams causing them.' },
  { id: 'support-intern', title: 'Customer Experience Intern', team: 'Support', location: 'Jakarta', type: 'Internship', remote: false, summary: 'Six months with a real team, real tickets and a mentor. Many of our leads started here.' },
];

export const CAREER_PERKS = [
  { title: 'Remote-friendly by default', body: 'Most roles are remote within +/- 3 hours of Jakarta. Offices are there when you want them, not required.' },
  { title: 'Real learning budget', body: '$1,500 a year for courses, books and conferences, plus five paid days to use it.' },
  { title: 'Health cover for family', body: 'Private medical, dental and optical from day one, extended to partners and children.' },
  { title: '20 days plus your birthday', body: 'Paid leave that we actively nag you to take, and the office closes between Christmas and New Year.' },
  { title: 'Staff discount', body: '40% off everything on VegasTech, with no cap and no blackout dates.' },
  { title: 'Equipment you choose', body: 'Pick your laptop and desk setup. We replace it every three years, no questions.' },
];

/* ------------------------------------------------------------------ blog -- */

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: 'Style' | 'Tech' | 'Beauty' | 'Home' | 'Behind the scenes';
  author: string;
  authorRole: string;
  publishedAt: string;
  readMinutes: number;
  cover: string;
  /** Section headings and paragraphs, rendered by `app/blog/[slug]`. */
  body: { heading: string; paragraphs: string[]; image?: string }[];
}

function unsplash(photo: string, w = 1200) {
  return `https://images.unsplash.com/${photo}?auto=format&fit=crop&q=80&w=${w}`;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'building-a-capsule-wardrobe',
    title: 'The 12-piece capsule wardrobe that actually works',
    excerpt:
      'Most capsule wardrobe guides quietly assume you work in an office and live somewhere cold. Here is a version built around real weather and real laundry days.',
    category: 'Style',
    author: 'Amara Sen',
    authorRole: 'Style editor',
    publishedAt: '2026-08-21',
    readMinutes: 7,
    cover: unsplash('photo-1490481651871-ab68de25d43d'),
    body: [
      {
        heading: 'Start with what you already wear',
        paragraphs: [
          'Before buying a single new item, put everything you have worn in the last three weeks in one place. That pile is your real wardrobe — the rest is aspiration, and it is why your wardrobe feels full while you have nothing to wear.',
          'Most people find the pile is between 15 and 20 items. That is the honest baseline a capsule is built from, not a magazine list.',
        ],
      },
      {
        heading: 'Two neutrals, one accent',
        paragraphs: [
          'A capsule works because everything combines with everything. Pick two neutrals that suit you and one accent colour. Every new purchase has to work with both neutrals, or it does not come in.',
          'This is also the cheapest rule to follow: it kills impulse buys that only match one thing you own.',
        ],
      },
      {
        heading: 'Buy the boring things properly',
        paragraphs: [
          'Spend on the pieces you wear twice a week — a coat, one pair of shoes, a bag. Save on the pieces you wear twice a month. A well-made coat outlasts four cheap ones and looks better on day 300.',
          'Everything in a capsule should survive being washed. If an item needs dry cleaning to look right, it will quietly stop being worn.',
        ],
      },
    ],
  },
  {
    slug: 'noise-cancelling-explained',
    title: 'What noise cancelling actually does — and when it does not',
    excerpt:
      'ANC is very good at engine drone and very bad at the person on a call behind you. Understanding why makes it much easier to pick headphones.',
    category: 'Tech',
    author: 'Devin Park',
    authorRole: 'Tech reviewer',
    publishedAt: '2026-08-14',
    readMinutes: 6,
    cover: unsplash('photo-1505740420928-5e560c06d30e'),
    body: [
      {
        heading: 'It works by cancelling waves, not blocking them',
        paragraphs: [
          'Active noise cancelling samples the sound around you and plays the inverse back into your ear, so the two waves largely cancel. That works beautifully on steady, low-frequency sound: aircraft engines, air conditioning, train rumble.',
          'Speech is neither steady nor low-frequency. It changes faster than the correction can be applied, which is why a chatty carriage still gets through headphones that erase a jet engine.',
        ],
      },
      {
        heading: 'Fit matters more than the spec sheet',
        paragraphs: [
          'Passive isolation — the physical seal — handles the high frequencies ANC cannot. A pair with mediocre ANC and an excellent seal often beats the reverse in a real office.',
          'For in-ears, that means trying every tip size in the box. Most people are wearing tips that are too small.',
        ],
      },
      {
        heading: 'What to look for instead of an ANC number',
        paragraphs: [
          'Transparency mode quality, how quickly it switches, multipoint pairing, and whether battery life holds up with ANC on. Those are the things you notice daily. The marketing decibel figure is measured in conditions you will never be in.',
        ],
      },
    ],
  },
  {
    slug: 'skincare-order-that-matters',
    title: 'The only skincare ordering rule worth remembering',
    excerpt:
      'Thinnest to thickest. That is most of it. Here is the short list of ingredients where the order genuinely changes the result.',
    category: 'Beauty',
    author: 'Yuki Tanaka',
    authorRole: 'Beauty writer',
    publishedAt: '2026-08-07',
    readMinutes: 5,
    cover: unsplash('photo-1556228720-195a672e8a03'),
    body: [
      {
        heading: 'Thinnest to thickest, then sunscreen',
        paragraphs: [
          'Water-based products first, oils and creams after, sunscreen last in the morning. A thick cream applied early forms a barrier the thinner serum behind it cannot get through.',
          'That single rule covers the majority of routines. Everything else is a special case.',
        ],
      },
      {
        heading: 'The three real special cases',
        paragraphs: [
          'Vitamin C likes a low pH, so it goes on clean skin before anything else. Retinoids go on dry skin at night, and buffering with moisturiser first genuinely reduces irritation without killing the effect.',
          'Acids and retinoids on the same night is how most people wreck their barrier. Alternate them.',
        ],
      },
      {
        heading: 'Give it eight weeks',
        paragraphs: [
          'Cell turnover takes roughly a month, so almost nothing shows a fair result before six to eight weeks. Changing products every two weeks means you never find out what works.',
        ],
      },
    ],
  },
  {
    slug: 'small-space-lighting',
    title: 'Lighting a small flat so it does not feel like an office',
    excerpt:
      'One bright ceiling light is the fastest way to make a small room feel smaller. Three cheap changes fix it.',
    category: 'Home',
    author: 'Marco Silva',
    authorRole: 'Home editor',
    publishedAt: '2026-07-29',
    readMinutes: 5,
    cover: unsplash('photo-1513506003901-1e6a229e2d15'),
    body: [
      {
        heading: 'Three sources, not one',
        paragraphs: [
          'Aim for at least three light sources at different heights in any room you spend evenings in: something overhead, something at eye level, something low. The overlap is what makes a space feel deep rather than flat.',
          'None of them need to be expensive. A floor lamp, a table lamp and a clip light will beat any single ceiling fitting.',
        ],
      },
      {
        heading: 'Warm bulbs, low and consistent',
        paragraphs: [
          'Stay between 2700K and 3000K for living spaces and keep every bulb in a room the same temperature. Mixed temperatures are the thing that reads as unfinished, even when nobody can name it.',
        ],
      },
      {
        heading: 'Put light where you look, not where you stand',
        paragraphs: [
          'Aim light at surfaces — a wall, a shelf, a plant — rather than into the middle of the room. Bounced light is softer, and lighting the edges of a small room is what makes it feel bigger.',
        ],
      },
    ],
  },
  {
    slug: 'how-we-pick-what-we-sell',
    title: 'How we decide what makes it onto VegasTech',
    excerpt:
      'We turn down roughly seven in ten products we are offered. Here is the checklist, including the parts that cost us money.',
    category: 'Behind the scenes',
    author: 'Priya Raman',
    authorRole: 'Head of buying',
    publishedAt: '2026-07-18',
    readMinutes: 8,
    cover: unsplash('photo-1441986300917-64674bd600d8'),
    body: [
      {
        heading: 'Someone here has to use it',
        paragraphs: [
          'Every product is used by a member of the buying team for at least two weeks before it is listed. It is slow and it is the single most useful filter we have — it catches the things that look fine in photos and disappoint in the hand.',
        ],
      },
      {
        heading: 'Return rate beats margin',
        paragraphs: [
          'A product with a great margin and a 30% return rate loses money and trust. We drop anything that sustains a return rate above 15% for reasons of quality or sizing, even when it sells well.',
          'That has cost us some popular listings. It is still the right call.',
        ],
      },
      {
        heading: 'Suppliers we can visit',
        paragraphs: [
          'We prioritise suppliers whose factories we can actually walk through, and we publish which ones we have audited. If we cannot verify a claim, we do not print it on the product page.',
        ],
      },
    ],
  },
  {
    slug: 'sneaker-sizing-guide',
    title: 'Why your sneaker size changes between brands',
    excerpt:
      'A 42 is not a 42. Last shape, not label size, is what decides whether a shoe fits — and it is knowable before you buy.',
    category: 'Style',
    author: 'Marcus Lee',
    authorRole: 'Footwear buyer',
    publishedAt: '2026-07-09',
    readMinutes: 6,
    cover: unsplash('photo-1552346154-21d32810aba3'),
    body: [
      {
        heading: 'The last decides the fit',
        paragraphs: [
          'A last is the foot-shaped mould a shoe is built around, and every brand uses its own. Two shoes labelled the same size can differ by close to a centimetre in internal length and much more in width.',
          'This is why a brand you fit perfectly in one model can be wrong in another from the same brand.',
        ],
      },
      {
        heading: 'Measure once, in the evening',
        paragraphs: [
          'Stand on paper, trace both feet, measure heel to longest toe in millimetres, and use the larger foot. Do it in the evening when your feet are at their largest — that is the size you actually need.',
          'Compare that number to the brand size chart rather than to your usual label size.',
        ],
      },
      {
        heading: 'Known offsets worth remembering',
        paragraphs: [
          'Classic terrace styles tend to run narrow, so wide feet should go up half a size. Chunky runners often fit long, so half a size down is common. Our product pages carry a fit note from the buyer for exactly this reason.',
        ],
      },
    ],
  },
];

export const BLOG_CATEGORIES = [
  'All',
  ...Array.from(new Set(BLOG_POSTS.map((post) => post.category))),
] as const;

export function getBlogPost(slug: string) {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

/** Same category first, newest first, never the post itself. */
export function relatedPosts(post: BlogPost, count = 3) {
  return BLOG_POSTS.filter((candidate) => candidate.slug !== post.slug)
    .sort((a, b) => {
      const categoryScore =
        Number(b.category === post.category) - Number(a.category === post.category);
      return categoryScore || b.publishedAt.localeCompare(a.publishedAt);
    })
    .slice(0, count);
}

/* ----------------------------------------------------------------- legal -- */

export const PRIVACY_UPDATED = 'August 12, 2026';
export const TERMS_UPDATED = 'August 12, 2026';

export const PRIVACY_CLAUSES: { heading: string; body: (string | string[])[] }[] = [
  {
    heading: 'What this policy covers',
    body: [
      'This policy explains what personal data VegasTech collects, why we collect it, how long we keep it and what you can ask us to do with it. It applies to novashop.example, the VegasTech mobile apps and any email or message we send you.',
      'It does not cover third-party sites we link to. Where we embed a third-party service, we say so and name the provider.',
    ],
  },
  {
    heading: 'Data we collect',
    body: [
      'We collect three kinds of data:',
      [
        'Data you give us — name, email, phone, delivery and billing addresses, order history, reviews, support messages and marketing preferences.',
        'Data from your use of the site — pages viewed, searches run, items added to a bag, device type, browser, approximate location from IP, and referring site.',
        'Data from payment and delivery partners — the result of a payment authorisation and delivery status. We never receive or store your full card number.',
      ],
    ],
  },
  {
    heading: 'Why we use it',
    body: [
      'We use your data to take and deliver orders, handle returns and refunds, provide support, prevent fraud, meet tax and consumer-law obligations, and — where you have agreed — to send marketing and personalise what you see.',
      'We do not sell your personal data. We do not use automated decision-making that has a legal effect on you.',
    ],
  },
  {
    heading: 'Cookies and analytics',
    body: [
      'Essential cookies keep you signed in and remember your bag; these cannot be switched off without breaking the site. Analytics and advertising cookies are set only after you accept them, and you can change your choice at any time from the cookie link in the footer.',
      'Where analytics or advertising tags are enabled by the store operator, the providers in use are listed in our cookie notice along with their own policies.',
    ],
  },
  {
    heading: 'Who we share it with',
    body: [
      'We share the minimum necessary with: payment processors, delivery carriers, our cloud hosting and email providers, fraud-prevention services, and professional advisers. Each is bound by contract to use the data only for the service they provide to us.',
      'We disclose data to authorities only where we are legally required to, and we tell you unless prohibited from doing so.',
    ],
  },
  {
    heading: 'How long we keep it',
    body: [
      'Account data is kept while your account is open and for 12 months after you close it. Order and invoice records are kept for seven years because tax law requires it. Support conversations are kept for three years. Analytics data is aggregated after 14 months.',
    ],
  },
  {
    heading: 'Your rights',
    body: [
      'You can ask us to give you a copy of your data, correct it, delete it, restrict how we use it, or stop using it for marketing. Email privacy@novashop.example and we will respond within 30 days.',
      'If you are unhappy with our response you can complain to your local data protection authority.',
    ],
  },
  {
    heading: 'Security',
    body: [
      'All traffic is encrypted in transit. Passwords are stored hashed and salted. Access to production data is restricted, logged and reviewed quarterly. We will notify you and the relevant authority within 72 hours of confirming a breach that affects you.',
    ],
  },
  {
    heading: "Children's data",
    body: [
      'VegasTech is not intended for children under 16 and we do not knowingly collect their data. If you believe a child has given us personal data, contact us and we will delete it.',
    ],
  },
  {
    heading: 'Changes and contact',
    body: [
      'We will post any change on this page and update the date at the top. Material changes are emailed to account holders at least 14 days before they take effect.',
      'Data controller: VegasTech Retail. Write to privacy@novashop.example or use the contact page.',
    ],
  },
];

export const TERMS_CLAUSES: { heading: string; body: (string | string[])[] }[] = [
  {
    heading: 'Agreement to these terms',
    body: [
      'By using VegasTech you agree to these terms. If you do not agree, please do not use the site. Where you buy as a business rather than a consumer, the consumer-specific rights below may not apply to you.',
    ],
  },
  {
    heading: 'Your account',
    body: [
      'You must be 16 or older to hold an account, give accurate details, and keep your password confidential. You are responsible for activity under your account until you tell us it has been compromised.',
      'We may suspend an account we reasonably believe is being used fraudulently, to abuse promotions, or to resell in breach of these terms.',
    ],
  },
  {
    heading: 'Orders and acceptance',
    body: [
      'Your order is an offer to buy. A contract forms when we email you to confirm dispatch, not when you place the order. Until then we may decline the order — for example if the item is out of stock, the price was clearly wrong, or we cannot verify payment.',
      'If we decline an order after taking payment, we refund it in full within five business days.',
    ],
  },
  {
    heading: 'Prices and payment',
    body: [
      'Prices include applicable tax unless stated otherwise and may change at any time before your order is confirmed. Delivery costs are shown before you pay.',
      'Obvious pricing errors are not binding. Where an error is clear, we will contact you to confirm or cancel rather than silently shipping at the wrong price.',
    ],
  },
  {
    heading: 'Delivery and risk',
    body: [
      'Delivery estimates are estimates, not guarantees. Risk in the goods passes to you on delivery; ownership passes once we have received full payment.',
      'If nobody is available to receive a parcel, the carrier will follow its own redelivery process. Parcels unclaimed after that are returned to us and refunded less the delivery cost.',
    ],
  },
  {
    heading: 'Returns and cancellation',
    body: [
      'You may cancel most orders within 14 days of delivery for any reason, and we offer 30 days as a matter of policy. Full detail, including the categories we cannot accept back, is on the Returns page and forms part of these terms.',
      'Nothing here limits your legal rights in respect of faulty or misdescribed goods.',
    ],
  },
  {
    heading: 'Reviews and content you post',
    body: [
      'You keep ownership of reviews and photos you post, and grant us a non-exclusive licence to display and reproduce them in connection with the product. Do not post anything unlawful, misleading, or that you do not have the right to share.',
      'We may remove content that breaches these rules, and we label reviews from verified purchases.',
    ],
  },
  {
    heading: 'Promotions and gift cards',
    body: [
      'Promotional codes are single-use unless stated, cannot be exchanged for cash, and may exclude discounted items. Gift cards are valid for 24 months, are not refundable, and are treated as cash if lost.',
    ],
  },
  {
    heading: 'Our liability',
    body: [
      'We do not exclude liability for death or personal injury caused by our negligence, for fraud, or for anything that cannot lawfully be excluded. Subject to that, our total liability for any order is limited to the amount you paid for it.',
      'We are not liable for indirect or consequential loss, including lost profit or lost opportunity.',
    ],
  },
  {
    heading: 'Governing law and changes',
    body: [
      'These terms are governed by the laws of the Republic of Indonesia, and disputes are subject to the courts of Jakarta.',
      'We may update these terms; the version in force is the one published when you place your order. Material changes are announced on this page 14 days in advance.',
    ],
  },
];

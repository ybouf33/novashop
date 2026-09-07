/**
 * Canonical demo catalog. `CatalogProduct` is a superset of the `Product`
 * interface exported by `components/deals/DealsProductCard.tsx`, so catalog
 * entries can be passed straight to that card without adaptation.
 */

export type ProductStatus = 'active' | 'draft' | 'archived';

export type CategoryGroup =
  | 'Fashion'
  | 'Shoes'
  | 'Electronics'
  | 'Beauty'
  | 'Bags'
  | 'Home'
  | 'Accessories'
  | 'Mouse'
  | 'Keyboard'
  | 'Mousepad'
  | 'Microphone'
  | 'iEMS'
  | 'Arm Sleeve'
  | 'Controller'
  | 'Headset';

export interface CatalogProduct {
  /* Fields consumed by DealsProductCard — names must stay in sync. */
  id: number;
  title: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  discount?: string | null;
  rating: number;
  reviews: number;
  image: string;

  /* Catalog extras. */
  slug: string;
  brand: string;
  group: CategoryGroup;
  images: string[];
  description: string;
  features: string[];
  specs: { label: string; value: string }[];
  colors: { name: string; hex: string; stock?: number }[];
  sizes: string[];
  stock: number;
  sku: string;
  status: ProductStatus;
  tags: string[];
  createdAt: string;
  unitsSold: number;
  isAffiliate?: boolean;
  affiliateUrl?: string;
  affiliateButtonText?: string;
}

/** Unsplash delivery URL. `photo` is the bare `photo-<id>` slug. */
function img(photo: string, w = 800) {
  return `https://images.unsplash.com/${photo}?auto=format&fit=crop&q=85&w=${w}`;
}

const SHOE_SIZES = ['36', '37', '38', '39', '40', '41', '42'];
const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const ONE_SIZE = ['One Size'];

const NEUTRALS = [
  { name: 'Black', hex: '#18181b' },
  { name: 'White', hex: '#fafafa' },
  { name: 'Sand', hex: '#d8cbb8' },
];

export const PRODUCTS: CatalogProduct[] = [
  {
    id: 1,
    slug: 'air-max-270-react',
    title: 'Air Max 270 React',
    category: "Women's Shoes",
    group: 'Shoes',
    brand: 'Nike',
    price: 129.99,
    originalPrice: 199.0,
    discount: '-35%',
    rating: 4.8,
    reviews: 12400,
    image: img('photo-1595950653106-6c9ebd614d3a'),
    images: [
      img('photo-1595950653106-6c9ebd614d3a'),
      img('photo-1542291026-7eec264c27ff'),
      img('photo-1584917865442-de89df76afd3'),
    ],
    description:
      'A cushioned everyday trainer built on a full-length React foam midsole with a visible Max Air unit at the heel. Breathable engineered mesh keeps the upper light through long days on your feet.',
    features: [
      'Full-length React foam midsole',
      'Visible Max Air heel unit',
      'Engineered mesh upper',
      'Rubber outsole with waffle tread',
    ],
    specs: [
      { label: 'Upper', value: 'Engineered mesh / synthetic' },
      { label: 'Midsole', value: 'React foam + Max Air' },
      { label: 'Closure', value: 'Lace-up' },
      { label: 'Weight', value: '298 g (size 40)' },
    ],
    colors: [
      { name: 'Blush', hex: '#f2c4c8' },
      { name: 'Black', hex: '#18181b' },
      { name: 'Cloud', hex: '#f1f2f6' },
    ],
    sizes: SHOE_SIZES,
    stock: 42,
    sku: 'NK-AM270-001',
    status: 'active',
    tags: ['bestseller', 'sale'],
    createdAt: '2026-03-11',
    unitsSold: 3820,
  },
  {
    id: 2,
    slug: 'sony-wh-1000xm5',
    title: 'Sony WH-1000XM5',
    category: 'Wireless Headphones',
    group: 'Electronics',
    brand: 'Sony',
    price: 299.0,
    originalPrice: 399.0,
    discount: '-25%',
    rating: 4.9,
    reviews: 9820,
    image: img('photo-1505740420928-5e560c06d30e'),
    images: [img('photo-1505740420928-5e560c06d30e'), img('photo-1546435770-a3e426bf472b')],
    description:
      'Industry-leading noise cancellation with two processors driving eight microphones. Thirty hours of battery, multipoint pairing, and a lightweight band you can wear all day.',
    features: [
      'Dual-processor noise cancellation',
      '30-hour battery, 3 min quick charge',
      'Multipoint Bluetooth pairing',
      'Speak-to-chat auto pause',
    ],
    specs: [
      { label: 'Driver', value: '30 mm carbon fibre composite' },
      { label: 'Battery', value: '30 h ANC on' },
      { label: 'Bluetooth', value: '5.2, LDAC / AAC / SBC' },
      { label: 'Weight', value: '250 g' },
    ],
    colors: [
      { name: 'Midnight', hex: '#1f2430' },
      { name: 'Platinum', hex: '#e6e3dc' },
    ],
    sizes: ONE_SIZE,
    stock: 18,
    sku: 'SN-XM5-BLK',
    status: 'active',
    tags: ['bestseller', 'sale'],
    createdAt: '2026-01-24',
    unitsSold: 2941,
  },
  {
    id: 3,
    slug: 'apple-watch-series-9',
    title: 'Apple Watch Series 9',
    category: '41mm Midnight Aluminium',
    group: 'Electronics',
    brand: 'Apple',
    price: 359.0,
    originalPrice: 429.0,
    discount: '-16%',
    rating: 4.9,
    reviews: 8710,
    image: img('photo-1508685096489-7aacd43bd3b1'),
    images: [img('photo-1508685096489-7aacd43bd3b1'), img('photo-1546435770-a3e426bf472b')],
    description:
      'The S9 chip brings a brighter 2000-nit display and on-device Siri. Double-tap answers calls and dismisses timers without touching the screen.',
    features: [
      'S9 SiP with 4-core Neural Engine',
      '2000-nit Retina display',
      'Double-tap gesture',
      'Crash and fall detection',
    ],
    specs: [
      { label: 'Case', value: '41 mm aluminium' },
      { label: 'Display', value: 'LTPO OLED, always-on' },
      { label: 'Battery', value: 'Up to 18 h' },
      { label: 'Water rating', value: '50 m / IP6X' },
    ],
    colors: [
      { name: 'Midnight', hex: '#1d1d21' },
      { name: 'Starlight', hex: '#f0e9dd' },
      { name: 'Pink', hex: '#f4d3d5' },
    ],
    sizes: ['41mm', '45mm'],
    stock: 7,
    sku: 'AP-AW9-41M',
    status: 'active',
    tags: ['bestseller'],
    createdAt: '2026-02-08',
    unitsSold: 2610,
  },
  {
    id: 4,
    slug: 'chanel-chance-eau-tendre',
    title: 'Chanel Chance Eau Tendre',
    category: 'Eau de Parfum 100ml',
    group: 'Beauty',
    brand: 'Chanel',
    price: 89.99,
    originalPrice: 120.0,
    discount: '-25%',
    rating: 4.7,
    reviews: 7455,
    image: img('photo-1541643600914-78b084683601'),
    images: [img('photo-1541643600914-78b084683601'), img('photo-1594035910387-fea47794261f')],
    description:
      'A soft floral-fruity signature: quince and grapefruit over jasmine absolute, resting on white musk and cedar. Lightly powdery, never heavy.',
    features: ['Top: quince, grapefruit', 'Heart: jasmine absolute', 'Base: white musk, cedar', 'Refillable 100 ml flacon'],
    specs: [
      { label: 'Volume', value: '100 ml' },
      { label: 'Family', value: 'Floral fruity' },
      { label: 'Concentration', value: 'Eau de parfum' },
      { label: 'Longevity', value: '6-8 hours' },
    ],
    colors: [],
    sizes: ['35ml', '50ml', '100ml'],
    stock: 64,
    sku: 'CH-CET-100',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-04-02',
    unitsSold: 1988,
  },
  {
    id: 5,
    slug: 'minimalist-shoulder-bag',
    title: 'Minimalist Shoulder Bag',
    category: 'Olive Green Leather',
    group: 'Bags',
    brand: 'Coach',
    price: 39.99,
    originalPrice: 59.0,
    discount: '-32%',
    rating: 4.8,
    reviews: 6903,
    image: img('photo-1590874103328-eac38a683ce7'),
    images: [img('photo-1590874103328-eac38a683ce7'), img('photo-1584917033904-47e130721951')],
    description:
      'A clean crescent silhouette in pebbled leather with a magnetic flap and an adjustable strap that converts from shoulder to crossbody.',
    features: ['Pebbled cowhide leather', 'Magnetic flap closure', 'Adjustable 60-120 cm strap', 'Interior zip pocket'],
    specs: [
      { label: 'Material', value: 'Pebbled cowhide' },
      { label: 'Dimensions', value: '26 x 16 x 7 cm' },
      { label: 'Strap drop', value: '30-60 cm' },
      { label: 'Lining', value: 'Recycled twill' },
    ],
    colors: [
      { name: 'Olive', hex: '#5d6144' },
      { name: 'Black', hex: '#18181b' },
      { name: 'Cognac', hex: '#9a5b34' },
    ],
    sizes: ONE_SIZE,
    stock: 121,
    sku: 'CO-MSB-OLV',
    status: 'active',
    tags: ['bestseller', 'sale'],
    createdAt: '2026-05-19',
    unitsSold: 4102,
  },
  {
    id: 6,
    slug: 'adidas-ultraboost-22',
    title: 'Adidas Ultraboost 22',
    category: "Men's Running Shoes",
    group: 'Shoes',
    brand: 'Adidas',
    price: 119.0,
    originalPrice: 170.0,
    discount: '-30%',
    rating: 4.7,
    reviews: 6120,
    image: img('photo-1542291026-7eec264c27ff'),
    images: [img('photo-1542291026-7eec264c27ff'), img('photo-1595950653106-6c9ebd614d3a')],
    description:
      'A responsive road shoe with a Primeknit+ upper that maps to the foot and a Boost midsole tuned for long, repeatable mileage.',
    features: ['Boost midsole', 'Primeknit+ adaptive upper', 'Linear Energy Push torsion system', 'Continental rubber outsole'],
    specs: [
      { label: 'Drop', value: '10 mm' },
      { label: 'Weight', value: '310 g (size 42)' },
      { label: 'Surface', value: 'Road' },
      { label: 'Support', value: 'Neutral' },
    ],
    colors: [
      { name: 'Core Black', hex: '#141414' },
      { name: 'Cloud White', hex: '#f4f4f2' },
    ],
    sizes: SHOE_SIZES,
    stock: 55,
    sku: 'AD-UB22-BLK',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-02-27',
    unitsSold: 2233,
  },
  {
    id: 7,
    slug: 'iphone-15-pro',
    title: 'iPhone 15 Pro',
    category: '256GB Blue Titanium',
    group: 'Electronics',
    brand: 'Apple',
    price: 1099.0,
    originalPrice: null,
    discount: null,
    rating: 4.9,
    reviews: 402,
    image: img('photo-1510557880182-3d4d3cba3f21'),
    images: [img('photo-1510557880182-3d4d3cba3f21')],
    description:
      'Aerospace-grade titanium, the A17 Pro chip, and a customisable Action button. The 48MP main camera shoots super-high-resolution stills and ProRes video straight to an external drive.',
    features: ['A17 Pro chip', '48MP main camera', 'Titanium frame', 'USB-C with USB 3 speeds'],
    specs: [
      { label: 'Display', value: '6.1" Super Retina XDR' },
      { label: 'Chip', value: 'A17 Pro' },
      { label: 'Storage', value: '256 GB' },
      { label: 'Ports', value: 'USB-C (USB 3)' },
    ],
    colors: [
      { name: 'Blue Titanium', hex: '#5c6a7c' },
      { name: 'Natural', hex: '#b7b0a8' },
      { name: 'Black', hex: '#3a3a3c' },
    ],
    sizes: ['128GB', '256GB', '512GB', '1TB'],
    stock: 23,
    sku: 'AP-IP15P-256',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-08-04',
    unitsSold: 512,
  },
  {
    id: 8,
    slug: 'gentle-monster-lilit-01',
    title: 'Gentle Monster Lilit 01',
    category: 'Acetate Sunglasses',
    group: 'Accessories',
    brand: 'Gentle Monster',
    price: 199.0,
    originalPrice: 259.0,
    discount: '-23%',
    rating: 4.7,
    reviews: 3971,
    image: img('photo-1511499767150-a48a237f0083'),
    images: [img('photo-1511499767150-a48a237f0083')],
    description:
      'An oversized rounded frame hand-polished from Italian acetate, with UV400 lenses and adjustable nose pads for a fit that stays put.',
    features: ['Italian acetate frame', 'UV400 protection', 'Adjustable nose pads', 'Hard case included'],
    specs: [
      { label: 'Lens width', value: '54 mm' },
      { label: 'Bridge', value: '20 mm' },
      { label: 'Temple', value: '145 mm' },
      { label: 'Lens', value: 'UV400 gradient' },
    ],
    colors: [
      { name: 'Tortoise', hex: '#7a4a24' },
      { name: 'Black', hex: '#18181b' },
    ],
    sizes: ONE_SIZE,
    stock: 3,
    sku: 'GM-LIL01-TRT',
    status: 'active',
    tags: ['sale', 'low-stock'],
    createdAt: '2026-06-15',
    unitsSold: 890,
  },
  {
    id: 9,
    slug: 'ribbed-knit-cardigan',
    title: 'Ribbed Knit Cardigan',
    category: 'Cream Beige',
    group: 'Fashion',
    brand: 'Zara',
    price: 64.5,
    originalPrice: null,
    discount: null,
    rating: 4.7,
    reviews: 46,
    image: img('photo-1434389677669-e08b4cac3105'),
    images: [img('photo-1434389677669-e08b4cac3105'), img('photo-1509631179647-0177331693ae')],
    description:
      'A relaxed drop-shoulder cardigan in a soft cotton-wool rib, with tonal buttons and deep patch pockets. Layers over everything.',
    features: ['Cotton-wool rib knit', 'Drop shoulder', 'Tonal horn buttons', 'Patch pockets'],
    specs: [
      { label: 'Composition', value: '62% cotton, 38% wool' },
      { label: 'Fit', value: 'Relaxed' },
      { label: 'Care', value: 'Hand wash cold' },
      { label: 'Origin', value: 'Portugal' },
    ],
    colors: [
      { name: 'Cream', hex: '#eee6d8' },
      { name: 'Charcoal', hex: '#3b3b3f' },
    ],
    sizes: APPAREL_SIZES,
    stock: 88,
    sku: 'ZA-RKC-CRM',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-08-12',
    unitsSold: 146,
  },
  {
    id: 10,
    slug: 'ninja-professional-blender',
    title: 'Ninja Professional Blender',
    category: '1000W 1.5L',
    group: 'Home',
    brand: 'Ninja',
    price: 89.99,
    originalPrice: 139.0,
    discount: '-35%',
    rating: 4.6,
    reviews: 4402,
    image: img('photo-1570222094114-d054a817e56b'),
    images: [img('photo-1570222094114-d054a817e56b')],
    description:
      'A 1000-watt motor with Total Crushing blades that turn ice and frozen fruit into smooth drinks in seconds. Dishwasher-safe pitcher.',
    features: ['1000 W motor base', 'Total Crushing blades', '1.5 L BPA-free pitcher', 'Three speed presets'],
    specs: [
      { label: 'Power', value: '1000 W' },
      { label: 'Capacity', value: '1.5 L' },
      { label: 'Speeds', value: '3 + pulse' },
      { label: 'Warranty', value: '2 years' },
    ],
    colors: [{ name: 'Black', hex: '#1c1c1e' }],
    sizes: ONE_SIZE,
    stock: 34,
    sku: 'NJ-PB1000',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-03-30',
    unitsSold: 1520,
  },
  {
    id: 11,
    slug: 'dior-sauvage-edp',
    title: 'Dior Sauvage',
    category: 'Eau de Parfum 100ml',
    group: 'Beauty',
    brand: 'Dior',
    price: 69.99,
    originalPrice: 139.99,
    discount: '-50%',
    rating: 4.8,
    reviews: 5210,
    image: img('photo-1594035910387-fea47794261f'),
    images: [img('photo-1594035910387-fea47794261f'), img('photo-1541643600914-78b084683601')],
    description:
      'Calabrian bergamot lifted by Sichuan pepper, with a warm amber and vanilla base. Radiant and long-lasting.',
    features: ['Top: Calabrian bergamot', 'Heart: Sichuan pepper, lavender', 'Base: amber, vanilla', 'Refillable'],
    specs: [
      { label: 'Volume', value: '100 ml' },
      { label: 'Family', value: 'Ambery fougère' },
      { label: 'Concentration', value: 'Eau de parfum' },
      { label: 'Longevity', value: '8-10 hours' },
    ],
    colors: [],
    sizes: ['60ml', '100ml', '200ml'],
    stock: 76,
    sku: 'DI-SVG-100',
    status: 'active',
    tags: ['bestseller', 'sale'],
    createdAt: '2026-01-16',
    unitsSold: 2760,
  },
  {
    id: 12,
    slug: 'coach-tabby-shoulder-26',
    title: 'Coach Tabby Shoulder 26',
    category: 'Pebbled Leather',
    group: 'Bags',
    brand: 'Coach',
    price: 129.0,
    originalPrice: 235.0,
    discount: '-45%',
    rating: 4.7,
    reviews: 4980,
    image: img('photo-1584917033904-47e130721951'),
    images: [img('photo-1584917033904-47e130721951'), img('photo-1590874103328-eac38a683ce7')],
    description:
      'The archive Tabby silhouette with its signature turnlock, carried short on the shoulder or long as a crossbody.',
    features: ['Signature turnlock closure', 'Two-way strap', 'Pebbled leather', 'Fabric lining with slip pocket'],
    specs: [
      { label: 'Material', value: 'Pebbled leather' },
      { label: 'Dimensions', value: '26 x 17 x 12 cm' },
      { label: 'Strap', value: 'Detachable, 55 cm drop' },
      { label: 'Hardware', value: 'Brass' },
    ],
    colors: [
      { name: 'Espresso', hex: '#4a3226' },
      { name: 'Chalk', hex: '#eee9e1' },
    ],
    sizes: ONE_SIZE,
    stock: 29,
    sku: 'CO-TAB26-ESP',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-04-21',
    unitsSold: 1866,
  },
  {
    id: 13,
    slug: 'smart-led-desk-lamp',
    title: 'Smart LED Desk Lamp',
    category: 'Dimmable Warm White',
    group: 'Home',
    brand: 'Xiaomi',
    price: 29.99,
    originalPrice: 39.99,
    discount: '-25%',
    rating: 4.5,
    reviews: 3480,
    image: img('photo-1534073828943-f801091bb18c'),
    images: [img('photo-1534073828943-f801091bb18c')],
    description:
      'Four lighting modes from 2700K to 6500K, app and voice control, and a flicker-free diffuser that is comfortable for long reading sessions.',
    features: ['2700K-6500K tunable', 'App and voice control', 'Flicker-free diffuser', 'USB-C powered'],
    specs: [
      { label: 'Colour temp', value: '2700-6500 K' },
      { label: 'Brightness', value: '520 lm' },
      { label: 'Power', value: '9 W USB-C' },
      { label: 'CRI', value: 'Ra 90' },
    ],
    colors: [
      { name: 'White', hex: '#f5f5f5' },
      { name: 'Graphite', hex: '#4b4b50' },
    ],
    sizes: ONE_SIZE,
    stock: 210,
    sku: 'XM-SLD-WHT',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-05-06',
    unitsSold: 1204,
  },
  {
    id: 14,
    slug: 'nike-air-force-1',
    title: 'Nike Air Force 1 ’07',
    category: "Women's Sneakers",
    group: 'Shoes',
    brand: 'Nike',
    price: 119.0,
    originalPrice: null,
    discount: null,
    rating: 4.9,
    reviews: 128,
    image: img('photo-1584917865442-de89df76afd3'),
    images: [img('photo-1584917865442-de89df76afd3'), img('photo-1595950653106-6c9ebd614d3a')],
    description:
      'The hardwood original, finished in crisp leather with a stitched Swoosh and the Air cushioning that started it all.',
    features: ['Full-grain leather upper', 'Encapsulated Air unit', 'Perforated toe box', 'Pivot-point outsole'],
    specs: [
      { label: 'Upper', value: 'Full-grain leather' },
      { label: 'Cushioning', value: 'Encapsulated Air' },
      { label: 'Closure', value: 'Lace-up' },
      { label: 'Style', value: 'CW2288-111' },
    ],
    colors: [
      { name: 'Triple White', hex: '#f7f7f5' },
      { name: 'Black', hex: '#18181b' },
    ],
    sizes: SHOE_SIZES,
    stock: 96,
    sku: 'NK-AF1-WHT',
    status: 'active',
    tags: ['new', 'bestseller'],
    createdAt: '2026-08-18',
    unitsSold: 640,
  },
  {
    id: 15,
    slug: 'woven-tote-bag',
    title: 'Woven Tote Bag',
    category: 'Natural Straw',
    group: 'Bags',
    brand: 'Zara',
    price: 78.0,
    originalPrice: null,
    discount: null,
    rating: 4.7,
    reviews: 51,
    image: img('photo-1441986300917-64674bd600d8'),
    images: [img('photo-1441986300917-64674bd600d8')],
    description:
      'Hand-woven seagrass with leather-trimmed handles and a drawstring lining, roomy enough for a laptop and a change of shoes.',
    features: ['Hand-woven seagrass', 'Leather handle trim', 'Cotton drawstring lining', 'Fits a 14" laptop'],
    specs: [
      { label: 'Material', value: 'Seagrass, leather trim' },
      { label: 'Dimensions', value: '38 x 32 x 14 cm' },
      { label: 'Handle drop', value: '22 cm' },
      { label: 'Lining', value: 'Cotton canvas' },
    ],
    colors: [{ name: 'Natural', hex: '#d9c39a' }],
    sizes: ONE_SIZE,
    stock: 47,
    sku: 'ZA-WTB-NAT',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-08-09',
    unitsSold: 122,
  },
  {
    id: 16,
    slug: 'sony-wf-c700n',
    title: 'Sony WF-C700N',
    category: 'Noise Cancelling Earbuds',
    group: 'Electronics',
    brand: 'Sony',
    price: 99.0,
    originalPrice: 119.0,
    discount: '-17%',
    rating: 4.6,
    reviews: 87,
    image: img('photo-1546435770-a3e426bf472b'),
    images: [img('photo-1546435770-a3e426bf472b'), img('photo-1505740420928-5e560c06d30e')],
    description:
      'Compact buds with active noise cancellation, ambient sound, and 15 hours of total playback with the case. IPX4 rated for workouts.',
    features: ['Active noise cancelling', 'Ambient sound mode', '15 h total playback', 'IPX4 splash resistant'],
    specs: [
      { label: 'Driver', value: '5 mm dynamic' },
      { label: 'Battery', value: '7.5 h + 7.5 h case' },
      { label: 'Bluetooth', value: '5.2, AAC / SBC' },
      { label: 'Rating', value: 'IPX4' },
    ],
    colors: [
      { name: 'Sage', hex: '#9aa88f' },
      { name: 'Black', hex: '#18181b' },
      { name: 'White', hex: '#f4f4f2' },
    ],
    sizes: ONE_SIZE,
    stock: 61,
    sku: 'SN-C700N-SGE',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-07-28',
    unitsSold: 318,
  },
  {
    id: 17,
    slug: 'oversized-wool-coat',
    title: 'Oversized Wool Coat',
    category: 'Camel',
    group: 'Fashion',
    brand: 'Zara',
    price: 189.0,
    originalPrice: 249.0,
    discount: '-24%',
    rating: 4.6,
    reviews: 214,
    image: img('photo-1509631179647-0177331693ae'),
    images: [img('photo-1509631179647-0177331693ae'), img('photo-1434389677669-e08b4cac3105')],
    description:
      'A double-faced wool blend coat with dropped shoulders, a concealed placket and a belt you can cinch or leave loose.',
    features: ['Double-faced wool blend', 'Concealed button placket', 'Removable belt', 'Fully lined'],
    specs: [
      { label: 'Composition', value: '70% wool, 30% polyamide' },
      { label: 'Fit', value: 'Oversized' },
      { label: 'Length', value: '112 cm (size M)' },
      { label: 'Care', value: 'Dry clean only' },
    ],
    colors: [
      { name: 'Camel', hex: '#c19a6b' },
      { name: 'Black', hex: '#18181b' },
    ],
    sizes: APPAREL_SIZES,
    stock: 26,
    sku: 'ZA-OWC-CML',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-06-02',
    unitsSold: 402,
  },
  {
    id: 18,
    slug: 'the-ordinary-niacinamide',
    title: 'Niacinamide 10% + Zinc 1%',
    category: 'Serum 60ml',
    group: 'Beauty',
    brand: 'The Ordinary',
    price: 12.9,
    originalPrice: null,
    discount: null,
    rating: 4.5,
    reviews: 18420,
    image: img('photo-1556742049-0cfed4f6a45d'),
    images: [img('photo-1556742049-0cfed4f6a45d')],
    description:
      'A high-strength vitamin and mineral blemish formula that visibly reduces the look of shine and congestion over time.',
    features: ['10% niacinamide', '1% zinc PCA', 'Water-based, oil-free', 'Fragrance free'],
    specs: [
      { label: 'Volume', value: '60 ml' },
      { label: 'Format', value: 'Water-based serum' },
      { label: 'Use', value: 'AM and PM' },
      { label: 'pH', value: '5.5-6.5' },
    ],
    colors: [],
    sizes: ['30ml', '60ml'],
    stock: 340,
    sku: 'TO-NIA-60',
    status: 'active',
    tags: ['bestseller'],
    createdAt: '2026-02-14',
    unitsSold: 8940,
  },
  {
    id: 19,
    slug: 'cold-brew-coffee-maker',
    title: 'Cold Brew Coffee Maker',
    category: '1.5L Borosilicate Glass',
    group: 'Home',
    brand: 'Hario',
    price: 45.0,
    originalPrice: null,
    discount: null,
    rating: 4.4,
    reviews: 61,
    image: img('photo-1515886657613-9f3515b0c78f'),
    images: [img('photo-1515886657613-9f3515b0c78f')],
    description:
      'A tall borosilicate carafe with a fine stainless mesh basket that steeps a smooth, low-acid brew overnight in the fridge.',
    features: ['Borosilicate glass carafe', 'Stainless steel mesh filter', 'Airtight silicone lid', 'Dishwasher safe'],
    specs: [
      { label: 'Capacity', value: '1.5 L' },
      { label: 'Material', value: 'Borosilicate glass' },
      { label: 'Filter', value: 'Stainless mesh' },
      { label: 'Steep time', value: '8-12 hours' },
    ],
    colors: [{ name: 'Clear', hex: '#e8eef0' }],
    sizes: ONE_SIZE,
    stock: 73,
    sku: 'HA-CBM-15',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-08-01',
    unitsSold: 168,
  },
  {
    id: 20,
    slug: 'adidas-samba-og',
    title: 'Adidas Samba OG',
    category: 'Cloud White / Black',
    group: 'Shoes',
    brand: 'Adidas',
    price: 100.0,
    originalPrice: null,
    discount: null,
    rating: 4.8,
    reviews: 176,
    image: img('photo-1529139574466-a303027c1d8b'),
    images: [img('photo-1529139574466-a303027c1d8b'), img('photo-1542291026-7eec264c27ff')],
    description:
      'The indoor football classic, kept exactly as it was: soft leather upper, suede T-toe overlay, gum rubber sole.',
    features: ['Leather upper with suede T-toe', 'Gum rubber outsole', 'Textile lining', 'Serrated three stripes'],
    specs: [
      { label: 'Upper', value: 'Leather / suede' },
      { label: 'Outsole', value: 'Gum rubber' },
      { label: 'Fit', value: 'Runs narrow' },
      { label: 'Style', value: 'B75806' },
    ],
    colors: [
      { name: 'Cloud White', hex: '#f2f0eb' },
      { name: 'Core Black', hex: '#141414' },
    ],
    sizes: SHOE_SIZES,
    stock: 5,
    sku: 'AD-SMB-WHT',
    status: 'active',
    tags: ['new', 'low-stock'],
    createdAt: '2026-07-19',
    unitsSold: 720,
  },
  {
    id: 21,
    slug: 'structured-shoulder-bag',
    title: 'Structured Shoulder Bag',
    category: 'Espresso Brown',
    group: 'Bags',
    brand: 'Coach',
    price: 189.0,
    originalPrice: null,
    discount: null,
    rating: 4.7,
    reviews: 29,
    image: img('photo-1591360236630-449db3532f67'),
    images: [img('photo-1591360236630-449db3532f67')],
    description:
      'A boxy top-handle bag in smooth calf leather with a suede-lined interior and a detachable strap for two ways to carry.',
    features: ['Smooth calf leather', 'Suede-lined interior', 'Detachable crossbody strap', 'Protective metal feet'],
    specs: [
      { label: 'Material', value: 'Smooth calf leather' },
      { label: 'Dimensions', value: '24 x 18 x 10 cm' },
      { label: 'Strap', value: 'Detachable, 52 cm' },
      { label: 'Lining', value: 'Suede' },
    ],
    colors: [
      { name: 'Espresso', hex: '#4a3226' },
      { name: 'Ink', hex: '#22283a' },
    ],
    sizes: ONE_SIZE,
    stock: 14,
    sku: 'CO-SSB-ESP',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-08-21',
    unitsSold: 74,
  },
  {
    id: 22,
    slug: 'linen-blend-shirt',
    title: 'Linen Blend Shirt',
    category: 'Relaxed Fit',
    group: 'Fashion',
    brand: 'Zara',
    price: 45.9,
    originalPrice: 59.9,
    discount: '-23%',
    rating: 4.4,
    reviews: 312,
    image: img('photo-1586528116311-ad8dd3c8310d'),
    images: [img('photo-1586528116311-ad8dd3c8310d'), img('photo-1509631179647-0177331693ae')],
    description:
      'A breathable linen-cotton shirt with a camp collar and a single chest pocket. Cut generously through the body.',
    features: ['55% linen, 45% cotton', 'Camp collar', 'Chest patch pocket', 'Machine washable'],
    specs: [
      { label: 'Composition', value: '55% linen, 45% cotton' },
      { label: 'Fit', value: 'Relaxed' },
      { label: 'Collar', value: 'Camp' },
      { label: 'Care', value: 'Machine wash 30°' },
    ],
    colors: [
      { name: 'Ecru', hex: '#eae3d5' },
      { name: 'Sky', hex: '#b6cbdc' },
      { name: 'Olive', hex: '#5d6144' },
    ],
    sizes: APPAREL_SIZES,
    stock: 132,
    sku: 'ZA-LBS-ECR',
    status: 'active',
    tags: ['sale'],
    createdAt: '2026-05-24',
    unitsSold: 968,
  },
  {
    id: 23,
    slug: 'samsung-galaxy-buds3',
    title: 'Samsung Galaxy Buds3',
    category: 'True Wireless Earbuds',
    group: 'Electronics',
    brand: 'Samsung',
    price: 149.0,
    originalPrice: 189.0,
    discount: '-21%',
    rating: 4.5,
    reviews: 1204,
    image: img('photo-1620916566398-39f1143ab7be'),
    images: [img('photo-1620916566398-39f1143ab7be')],
    description:
      'Blade-style buds with adaptive ANC, 360 audio, and seamless handoff across Galaxy devices.',
    features: ['Adaptive noise cancelling', '360 audio with head tracking', 'Auto switch across devices', 'IP57 rated'],
    specs: [
      { label: 'Driver', value: '2-way (tweeter + woofer)' },
      { label: 'Battery', value: '6 h + 24 h case' },
      { label: 'Bluetooth', value: '5.4, SSC / AAC' },
      { label: 'Rating', value: 'IP57' },
    ],
    colors: [
      { name: 'Silver', hex: '#d8dade' },
      { name: 'White', hex: '#f6f6f4' },
    ],
    sizes: ONE_SIZE,
    stock: 0,
    sku: 'SS-GB3-SLV',
    status: 'active',
    tags: ['sale', 'out-of-stock'],
    createdAt: '2026-06-28',
    unitsSold: 1440,
  },
  {
    id: 24,
    slug: 'ceramic-table-lamp',
    title: 'Ceramic Table Lamp',
    category: 'Matte Sand',
    group: 'Home',
    brand: 'Hay',
    price: 89.0,
    originalPrice: null,
    discount: null,
    rating: 4.5,
    reviews: 24,
    image: img('photo-1515886657613-9f3515b0c78f'),
    images: [img('photo-1515886657613-9f3515b0c78f')],
    description:
      'A hand-thrown ceramic base in a matte sand glaze with a woven linen shade that casts a soft, even pool of light.',
    features: ['Hand-thrown ceramic base', 'Woven linen shade', 'In-line dimmer switch', 'E27 fitting'],
    specs: [
      { label: 'Height', value: '46 cm' },
      { label: 'Shade', value: '28 cm linen' },
      { label: 'Fitting', value: 'E27, max 40 W' },
      { label: 'Cable', value: '180 cm braided' },
    ],
    colors: NEUTRALS,
    sizes: ONE_SIZE,
    stock: 41,
    sku: 'HA-CTL-SND',
    status: 'active',
    tags: ['new'],
    createdAt: '2026-07-11',
    unitsSold: 96,
  },
];

export const CATEGORY_GROUPS: CategoryGroup[] = [
  'Fashion',
  'Shoes',
  'Electronics',
  'Beauty',
  'Bags',
  'Home',
  'Accessories',
];

export const ALL_BRANDS = [...new Set(PRODUCTS.map((p) => p.brand))].sort();

export const PRICE_BOUNDS = {
  min: 0,
  max: Math.ceil(Math.max(...PRODUCTS.map((p) => p.price)) / 100) * 100,
};

export function getProduct(id: number | string) {
  const numeric = typeof id === 'number' ? id : Number(id);
  if (Number.isFinite(numeric)) {
    const byId = PRODUCTS.find((p) => p.id === numeric);
    if (byId) return byId;
  }
  return PRODUCTS.find((p) => p.slug === String(id));
}

/**
 * Detail URL for a catalog id. `app/products/[id]` prerenders slugs, so prefer a
 * slug where one exists and fall back to the raw id for anything not in the
 * catalog (it still resolves — `getProduct` accepts either form).
 */
export function productPathById(id: number | string) {
  return `/products/${getProduct(id)?.slug ?? id}`;
}

export function searchProducts(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  return PRODUCTS.filter((p) => {
    const haystack = `${p.title} ${p.brand} ${p.category} ${p.group} ${p.tags.join(' ')}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'rating' | 'popular';

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'featured', label: 'Featured' },
  { key: 'newest', label: 'Newest' },
  { key: 'price-asc', label: 'Price: Low to High' },
  { key: 'price-desc', label: 'Price: High to Low' },
  { key: 'rating', label: 'Top Rated' },
  { key: 'popular', label: 'Most Popular' },
];

export interface ProductFilters {
  groups?: CategoryGroup[];
  brands?: string[];
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  onSaleOnly?: boolean;
  inStockOnly?: boolean;
  query?: string;
  sort?: SortKey;
}

export function filterProducts(filters: ProductFilters = {}) {
  const {
    groups = [],
    brands = [],
    priceMin,
    priceMax,
    minRating,
    onSaleOnly,
    inStockOnly,
    query,
    sort = 'featured',
  } = filters;

  let result = query ? searchProducts(query) : [...PRODUCTS];

  if (groups.length) result = result.filter((p) => groups.includes(p.group));
  if (brands.length) result = result.filter((p) => brands.includes(p.brand));
  if (priceMin != null) result = result.filter((p) => p.price >= priceMin);
  if (priceMax != null) result = result.filter((p) => p.price <= priceMax);
  if (minRating != null) result = result.filter((p) => p.rating >= minRating);
  if (onSaleOnly) result = result.filter((p) => p.discount != null);
  if (inStockOnly) result = result.filter((p) => p.stock > 0);

  switch (sort) {
    case 'newest':
      return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'price-asc':
      return result.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return result.sort((a, b) => b.price - a.price);
    case 'rating':
      return result.sort((a, b) => b.rating - a.rating);
    case 'popular':
      return result.sort((a, b) => b.unitsSold - a.unitsSold);
    default:
      // "Featured" keeps the curated order the catalog is authored in.
      return result;
  }
}

/** Same group first, then same brand, never the product itself. */
export function relatedProducts(product: CatalogProduct, count = 6) {
  const scored = PRODUCTS.filter((p) => p.id !== product.id).map((p) => ({
    product: p,
    score: (p.group === product.group ? 2 : 0) + (p.brand === product.brand ? 1 : 0),
  }));
  return scored
    .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating)
    .slice(0, count)
    .map((s) => s.product);
}

export function productsByTag(tag: string) {
  return PRODUCTS.filter((p) => p.tags.includes(tag));
}

function normalizeTitle(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Resolves a product detail URL from a display title.
 *
 * The older pages (`/deals`, `/new-arrivals`, `/best-sellers`, `BestDeals`) keep
 * their own hand-written arrays with their own id ranges, so their ids can't be
 * used to look up a catalog entry. Their titles are shortened variants of the
 * catalog titles ("Dior Sauvage Eau" vs "Dior Sauvage"), so match on a
 * normalized prefix in either direction and fall back to the catalog index when
 * a product genuinely isn't in it. That way a card is never a dead link.
 */
export function productHref(title?: string, idOrSlug?: string | number) {
  if (idOrSlug != null && idOrSlug !== '') {
    return `/products/${idOrSlug}`;
  }
  if (!title) return '/products';
  const needle = normalizeTitle(title);
  if (needle.length >= 3) {
    const match = PRODUCTS.find((p) => {
      const candidate = normalizeTitle(p.title);
      const [shorter, longer] =
        candidate.length <= needle.length ? [candidate, needle] : [needle, candidate];
      return shorter.length >= 3 && (longer.startsWith(shorter) || longer.includes(shorter));
    });
    if (match) return `/products/${match.slug}`;
  }
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (slug) return `/products/${slug}`;
  return '/products';
}

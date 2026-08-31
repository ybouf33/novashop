/**
 * Demo store directory. Opening hours are stored as `[open, close]` in 24-hour
 * local time (or `null` for closed) indexed by day 0 = Sunday, matching
 * `Date.prototype.getDay()` so "open now" needs no lookup table.
 */

export type DayHours = [open: string, close: string] | null;

export interface StoreLocation {
  id: string;
  name: string;
  city: string;
  region: string;
  address: string[];
  phone: string;
  /** Sunday-first, seven entries. */
  hours: DayHours[];
  services: string[];
  /** Used for the "get directions" link. */
  coords: { lat: number; lng: number };
  flagship?: boolean;
}

const WEEKDAY_9_9: DayHours[] = [
  ['11:00', '19:00'],
  ['09:00', '21:00'],
  ['09:00', '21:00'],
  ['09:00', '21:00'],
  ['09:00', '21:00'],
  ['09:00', '22:00'],
  ['10:00', '22:00'],
];

const MALL_HOURS: DayHours[] = [
  ['10:00', '21:00'],
  ['10:00', '21:00'],
  ['10:00', '21:00'],
  ['10:00', '21:00'],
  ['10:00', '21:00'],
  ['10:00', '22:00'],
  ['10:00', '22:00'],
];

const OUTLET_HOURS: DayHours[] = [
  null,
  ['09:30', '18:00'],
  ['09:30', '18:00'],
  ['09:30', '18:00'],
  ['09:30', '18:00'],
  ['09:30', '20:00'],
  ['09:30', '20:00'],
];

export const STORE_SERVICES = [
  'Click & collect',
  'Returns desk',
  'Personal styling',
  'Tech support bar',
  'Gift wrapping',
  'Same-day pickup',
] as const;

export const STORES: StoreLocation[] = [
  {
    id: 'jakarta-flagship',
    name: 'NovaShop Jakarta Flagship',
    city: 'Jakarta',
    region: 'DKI Jakarta',
    address: ['Jl. Jenderal Sudirman Kav. 52-53', 'SCBD Lot 8, Level 1', 'Jakarta 12190'],
    phone: '+62 21 5000 1234',
    hours: WEEKDAY_9_9,
    services: ['Click & collect', 'Returns desk', 'Personal styling', 'Tech support bar', 'Gift wrapping', 'Same-day pickup'],
    coords: { lat: -6.2251, lng: 106.8095 },
    flagship: true,
  },
  {
    id: 'jakarta-kelapa-gading',
    name: 'NovaShop Kelapa Gading',
    city: 'Jakarta',
    region: 'DKI Jakarta',
    address: ['Mall Kelapa Gading 3, Unit 2-18', 'Jl. Boulevard Raya', 'Jakarta 14240'],
    phone: '+62 21 5000 1235',
    hours: MALL_HOURS,
    services: ['Click & collect', 'Returns desk', 'Gift wrapping'],
    coords: { lat: -6.1583, lng: 106.9072 },
  },
  {
    id: 'bandung-dago',
    name: 'NovaShop Dago',
    city: 'Bandung',
    region: 'West Java',
    address: ['Jl. Ir. H. Djuanda 108', 'Ground floor', 'Bandung 40132'],
    phone: '+62 22 5000 4321',
    hours: MALL_HOURS,
    services: ['Click & collect', 'Returns desk', 'Personal styling', 'Same-day pickup'],
    coords: { lat: -6.8862, lng: 107.6132 },
  },
  {
    id: 'surabaya-tunjungan',
    name: 'NovaShop Tunjungan',
    city: 'Surabaya',
    region: 'East Java',
    address: ['Tunjungan Plaza 6, Level 3', 'Jl. Embong Malang 1', 'Surabaya 60261'],
    phone: '+62 31 5000 7788',
    hours: MALL_HOURS,
    services: ['Click & collect', 'Returns desk', 'Tech support bar'],
    coords: { lat: -7.2623, lng: 112.7386 },
  },
  {
    id: 'bali-seminyak',
    name: 'NovaShop Seminyak',
    city: 'Denpasar',
    region: 'Bali',
    address: ['Jl. Kayu Aya 27', 'Seminyak', 'Badung 80361'],
    phone: '+62 361 5000 9900',
    hours: WEEKDAY_9_9,
    services: ['Click & collect', 'Returns desk', 'Personal styling', 'Gift wrapping'],
    coords: { lat: -8.6844, lng: 115.1571 },
  },
  {
    id: 'medan-outlet',
    name: 'NovaShop Medan Outlet',
    city: 'Medan',
    region: 'North Sumatra',
    address: ['Jl. Gatot Subroto 288', 'Outlet Park, Unit 4', 'Medan 20123'],
    phone: '+62 61 5000 3344',
    hours: OUTLET_HOURS,
    services: ['Click & collect', 'Returns desk'],
    coords: { lat: 3.5896, lng: 98.6478 },
  },
  {
    id: 'yogyakarta-malioboro',
    name: 'NovaShop Malioboro',
    city: 'Yogyakarta',
    region: 'DI Yogyakarta',
    address: ['Jl. Malioboro 52', 'Level 2', 'Yogyakarta 55213'],
    phone: '+62 274 5000 6600',
    hours: MALL_HOURS,
    services: ['Click & collect', 'Returns desk', 'Gift wrapping', 'Same-day pickup'],
    coords: { lat: -7.7925, lng: 110.3658 },
  },
  {
    id: 'makassar-panakkukang',
    name: 'NovaShop Panakkukang',
    city: 'Makassar',
    region: 'South Sulawesi',
    address: ['Mall Panakkukang, Level 1', 'Jl. Boulevard', 'Makassar 90231'],
    phone: '+62 411 5000 2200',
    hours: MALL_HOURS,
    services: ['Click & collect', 'Returns desk'],
    coords: { lat: -5.1503, lng: 119.4462 },
  },
];

export const STORE_CITIES = ['All cities', ...new Set(STORES.map((store) => store.city))];

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function dayName(index: number) {
  return DAY_NAMES[index] ?? '';
}

/** `"09:00"` -> `"9am"`, `"21:30"` -> `"9:30pm"`. */
export function formatHour(value: string) {
  const [rawHour, rawMinute] = value.split(':');
  const hour = Number(rawHour);
  const minute = Number(rawMinute);
  const suffix = hour >= 12 ? 'pm' : 'am';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return minute ? `${display}:${String(minute).padStart(2, '0')}${suffix}` : `${display}${suffix}`;
}

export function formatDayHours(hours: DayHours) {
  if (!hours) return 'Closed';
  return `${formatHour(hours[0])} – ${formatHour(hours[1])}`;
}

/**
 * Whether a store is trading at `date`. Taken from the visitor's own clock, so
 * callers must capture the date after mount — computing it during render would
 * desync SSR and hydration.
 */
export function isOpenAt(store: StoreLocation, date: Date) {
  const hours = store.hours[date.getDay()];
  if (!hours) return false;

  const minutes = date.getHours() * 60 + date.getMinutes();
  const [openHour, openMinute] = hours[0].split(':').map(Number);
  const [closeHour, closeMinute] = hours[1].split(':').map(Number);

  return minutes >= openHour * 60 + openMinute && minutes < closeHour * 60 + closeMinute;
}

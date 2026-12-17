import type { Database, Json } from '../types/database.types';

const local = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Ljubljana',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function clubClock(date: Date) {
  const parts = Object.fromEntries(local.formatToParts(date).map((p) => [p.type, p.value]));
  const minutes = Number(parts.hour) * 60 + Number(parts.minute);
  return {
    day: [parts.year, parts.month, parts.day].join('-'),
    minutes,
  };
}

export function clubTime(date: Date) {
  const { day, minutes } = clubClock(date);
  return { day, index: Math.floor((minutes - 300) / 15) };
}

// UTC je tu koledarska os. Lokalni dan ob premiku ure nima nujno 24 ur.
export function daysFrom(day: string) {
  return Array.from({ length: 8 }, (_, i) =>
    new Date(Date.parse(day) + i * 86400000).toISOString().slice(0, 10),
  );
}
export function displayDay(day: string) {
  return day.split('-').reverse().join('. ');
}
export function time(i: number) {
  return [5 + Math.floor(i / 4), 15 * (i % 4)].map((n) => String(n).padStart(2, '0')).join(':');
}
export const slots = Array.from({ length: 76 }, (_, i) => time(i) + '–' + time(i + 1));

// Indeksi ostanejo absolutni, ker se z njimi bere dnevni rezultat RPC.
const intervals = slots.map((label, index) => ({ label, index }));
export function intervalsFrom(index: number) {
  return intervals.slice(Math.max(0, index));
}

export function intervalSelection(
  now: ReturnType<typeof clubTime>,
  day: string,
  requested: number,
) {
  const first = day === now.day ? Math.max(0, now.index) : 0;
  return { first, index: Math.max(first, Math.min(slots.length - 1, requested)) };
}

export const states = {
  free: { label: 'Prazno', fill: '#edf5e6', ink: '#354e3e' },
  low: { label: 'Nizka', fill: '#a6d9bb', ink: '#154630' },
  high: { label: 'Visoka', fill: '#ffe5a1', ink: '#61430c' },
  full: { label: 'Polno', fill: '#ffc28d', ink: '#66320b' },
  over: { label: 'Preseženo', fill: '#ffa59d', ink: '#780f21' },
  exclusive: { label: 'Rezervirano', fill: '#dbc9f5', ink: '#49236a' },
  unknown: { label: 'Ni podatka', fill: '#e5e5e5', ink: '#353535' },
};
export type Slot = { count: number | null; events: string[]; reserved: string[] };
export function occupancy({ count, reserved }: Slot, capacity: number) {
  if (reserved.length) return 'exclusive';
  if (count === null) return 'unknown';
  if (count > capacity) return 'over';
  if (count === capacity) return 'full';
  if (count >= 0.75 * capacity) return 'high';
  return count ? 'low' : 'free';
}

function events(value: Json) {
  if (!Array.isArray(value)) throw Error('Vrste terminov');
  return value.map((kind) => {
    if (kind === 'trening') return 'trening';
    if (kind === 'jahalna_sola') return 'jahalno šolo';
    throw Error('Vrsta termina');
  });
}
function parseSlot(value: Json): Slot {
  if (!Array.isArray(value)) throw Error('Interval');
  const [count, types, reserved] = value;
  if (count !== null && (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0))
    throw Error('Število konj');
  return {
    count,
    events: events(types).map((t) => (t === 'trening' ? 'Trening' : 'Jahalna šola')),
    reserved: events(reserved),
  };
}

type Row = Database['public']['Functions']['pregled_zasedenosti_v2']['Returns'][number];
// PostgreSQL NUMERIC lahko odjemalec vrne tudi kot decimalni niz.
function coordinate(value: number | string) {
  if (typeof value === 'number') return value;
  return /^-?\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
}

type MapRow = Omit<Row, 'pozicija_x' | 'pozicija_y'> & {
  pozicija_x: number | string;
  pozicija_y: number | string;
};

export function parsePlace(row: MapRow) {
  const x = coordinate(row.pozicija_x);
  const y = coordinate(row.pozicija_y);
  const { geometrija: g, intervali, id, ime, vrsta, kapaciteta } = row;
  if (
    !g ||
    typeof g !== 'object' ||
    Array.isArray(g) ||
    !Array.isArray(intervali) ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !(kapaciteta > 0) ||
    intervali.length !== (vrsta === 'boks' ? 0 : 76)
  )
    throw Error('Podatki tlorisa');
  const points = typeof g.points === 'string' ? g.points : undefined;
  const radius = typeof g.r === 'number' ? g.r : undefined;
  if (!(radius && radius > 0) && !points?.match(/^(?:\d+,\d+ ){2,}\d+,\d+$/))
    throw Error('Geometrija');
  return {
    id,
    name: ime,
    kind: vrsta,
    capacity: kapaciteta,
    x,
    y,
    points,
    radius,
    box: typeof g.number === 'number' ? g.number : null,
    day: intervali.map(parseSlot),
  };
}
export type Place = ReturnType<typeof parsePlace>;
export function summary(place: Place, index: number) {
  const slot = place.day[index];
  const state = states[occupancy(slot, place.capacity)];
  const ratio = slot.count === null ? '?' : slot.count + '/' + place.capacity;
  const over = slot.count !== null && slot.count > place.capacity;
  const details = [
    slot.reserved.length ? 'Rezervirano za ' + slot.reserved.join(' in ') : state.label,
    ...slot.events.filter(
      (e) => !slot.reserved.includes(e === 'Trening' ? 'trening' : 'jahalno šolo'),
    ),
    over ? 'Presežena kapaciteta!' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return { state, ratio, details, over, short: slot.reserved.length ? 'R' : ratio };
}

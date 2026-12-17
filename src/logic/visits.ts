import type { Database } from '../types/database.types';
import type { Place } from './occupancy';
export type Use = { place: number; a: string; b: string; horses: number[] };
export type Visit = { arrival: string; departure: string; uses: Use[] };

export function minutes(s: string) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(s)) return NaN;
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
}
export function validate(v: Visit) {
  const start = minutes(v.arrival),
    end = minutes(v.departure);
  if (!(start >= 300 && end > start)) return 'Vpiši prihod in odhod po vrsti med 05:00 in 24:00.';
  for (const [i, u] of v.uses.entries()) {
    const a = minutes(u.a),
      b = minutes(u.b);
    if (!(start <= a && a < b && b <= end))
      return 'Uporaba mora biti znotraj obiska. Preveri čas pri objektu ' + (i + 1) + '.';
    if (!u.place || !u.horses.length || new Set(u.horses).size !== u.horses.length)
      return 'Izberi objekt in konje pri uporabi ' + (i + 1) + '.';
    if (
      v.uses
        .slice(0, i)
        .some((x) => x.a < u.b && u.a < x.b && x.horses.some((h) => u.horses.includes(h)))
    )
      return 'Isti konj ima prekrivajoča se časa uporabe.';
  }
}
export function forecastLabel(p: Pick<Place, 'capacity' | 'day'>, u: Pick<Use, 'a' | 'b'>) {
  const slots = p.day.slice(
    Math.floor((minutes(u.a) - 300) / 15),
    Math.ceil((minutes(u.b) - 300) / 15),
  );
  if (!slots.length) return '';
  const peak = Math.max(...slots.map((s) => s.count ?? 0));
  const text = peak > p.capacity ? 'Prezasedeno' : peak === p.capacity ? 'Polno' : '';
  return [
    text,
    slots.some((s) => s.count === null) ? 'Delno neznana zasedenost' : '',
    peak + '/' + p.capacity,
  ]
    .filter(Boolean)
    .join(' · ');
}

export type Reservation =
  Database['public']['Functions']['rezervacije_objektov']['Returns'][number];

// Četrturni vrh ne pove, ali se konkretni minuti res prekrivata.
export function reservationWarnings(uses: Use[], reservations: Reservation[]) {
  return reservations
    .filter((r) =>
      uses.some((u) => {
        const a = minutes(u.a),
          b = minutes(u.b);
        return (
          u.place === r.objekt_id &&
          a >= 300 &&
          a < b &&
          a < minutes(r.konec.slice(0, 5)) &&
          b > minutes(r.zacetek.slice(0, 5))
        );
      }),
    )
    .map((r) => {
      const purpose = r.vrsta === 'trening' ? 'trening' : 'jahalno šolo';
      const from = r.zacetek.slice(0, 5).replace(':', '.');
      const to = r.konec.slice(0, 5).replace(':', '.');
      return (
        r.ime + ' · Celoten objekt je med ' + from + ' in ' + to + ' rezerviran za ' + purpose + '.'
      );
    });
}

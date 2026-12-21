import { clubClock, daysFrom, time } from './occupancy.ts';
import { minutes } from './visits.ts';
import type { Tables } from '../types/database.types';
import type { Profile } from '../data/auth';

export type Training = Tables<'organizirani_termini'>;
export const kinds = { trening: 'Trening', jahalna_sola: 'Jahalna šola' };
export type Draft = {
  day: string;
  start: string;
  duration: string;
  trainer: string;
  place: number;
  kind: keyof typeof kinds;
  exclusive: boolean;
  seats: string;
  member: string;
  individual: boolean;
};
export function draftFor(day: string, trainer: string, place: number, row?: Training): Draft {
  return {
    day,
    member: row?.clan_id ?? '',
    individual: !!row?.clan_id,
    start: row?.zacetek.slice(0, 5) ?? '10:00',
    duration: row
      ? String(minutes(row.konec.slice(0, 5)) - minutes(row.zacetek.slice(0, 5)))
      : '60',
    trainer: row?.trener_id ?? trainer,
    place: row?.objekt_id ?? place,
    kind: row?.vrsta === 'jahalna_sola' ? 'jahalna_sola' : 'trening',
    exclusive: row?.ekskluzivno ?? false,
    seats: String(row?.stevilo_udelezencev ?? ''),
  };
}
export function canManage(profile: Pick<Profile, 'id' | 'role'>, trainer: string) {
  return profile.role === 'vodja' || (profile.role === 'trener' && profile.id === trainer);
}
export function trainingEnd(start: string, duration: string) {
  const from = minutes(start);
  if (!(from >= 300) || !/^\d+$/.test(duration) || Number(duration) <= 0) return '';
  const end = from + Number(duration);
  if (end > 1440) return '';
  return [Math.floor(end / 60), end % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
export function firstTrainingMinute(now: Date) {
  const local = clubClock(now);
  // Začetek je zapisan na minuto. Po prvi sekundi je ta minuta že v preteklosti.
  return {
    day: local.day,
    minute: Math.max(
      300,
      local.minutes + (now.getUTCSeconds() || now.getUTCMilliseconds() ? 1 : 0),
    ),
  };
}

export function newTrainingDay(day: string, now: Date) {
  const first = firstTrainingMinute(now);
  const selected = day < first.day ? first.day : day;
  if (selected > first.day || first.minute <= 600) return { day: selected, start: '10:00' };
  const next = Math.ceil((first.minute - 300) / 15);
  return next <= 72
    ? { day: selected, start: time(next) }
    : { day: daysFrom(first.day)[1], start: '10:00' };
}

export function trainingTimeIssue(d: Draft, now: Date) {
  const first = firstTrainingMinute(now);
  const date = new Date(d.day);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== d.day)
    return 'Izberi veljaven datum.';
  if (d.day < first.day) return 'Izberi današnji ali prihodnji datum.';
  const start = minutes(d.start);
  if (!(start >= 300 && start < 1440)) return 'Začetek mora biti med 05:00 in 23:59.';
  if (d.day === first.day && start < first.minute)
    return 'Začetek termina je že minil. Izberi poznejšo uro ali datum.';
  if (!/^\d+$/.test(d.duration) || Number(d.duration) <= 0)
    return 'Trajanje mora biti pozitivno celo število minut.';
  if (!trainingEnd(d.start, d.duration))
    return 'Termin bi se končal po 24:00. Skrajšaj trajanje ali izberi zgodnejši začetek.';
}
export function validateTraining(d: Draft, now = new Date()) {
  const problem = trainingTimeIssue(d, now);
  if (problem) return problem;
  if (d.kind === 'trening' && d.individual && !d.member) return 'Izberi člana.';
  if (!d.place || !d.trainer) return 'Izberi objekt in odgovornega trenerja.';
  if (
    (d.kind === 'jahalna_sola' || !d.individual) &&
    (!/^[1-9]\d*$/.test(d.seats) || Number(d.seats) > 2147483647)
  )
    return 'Vpiši pozitivno celo število mest.';
}
export function trainingFields(d: Draft) {
  return {
    clan_id: (d.kind === 'trening' && d.individual && d.member) || null,
    konj_id: null,
    datum: d.day,
    zacetek: d.start,
    konec: trainingEnd(d.start, d.duration),
    objekt_id: d.place,
    trener_id: d.trainer,
    vrsta: d.kind,
    ekskluzivno: d.exclusive,
    stevilo_udelezencev: d.kind === 'jahalna_sola' || !d.individual ? Number(d.seats) : null,
  };
}
export function trainingError(code: string, message = '') {
  if (code === 'P0906') return 'Za spremembo časa uporabi zahtevek za prestavitev.';
  if (code === 'P0903') return 'Trener, član, konj ali objekt je v tem času zaseden.';
  if (code === 'P0902') return 'Preveri člana in trenerja.';
  if (code === 'P0701') return 'Določi število mest.';
  if (code === 'P0702')
    return 'Termin ima potrjene prijave. Ohrani vrsto termina in vsaj toliko mest, kot je prijav.';
  if (code === 'P0401' || code === '22008' || (code === '23514' && message.includes('a04_ure')))
    return 'načrtovanje terminov v preteklosti ali v času zaprtja kluba ni mogoče';
  if (code === '23P01' && message.includes('a08_konj'))
    return 'Dodeljeni konj je takrat že zaseden. Spremeni čas ali dodelitev.';
  if (code === '23P01')
    return 'Termin se prekriva z ekskluzivno uporabo istega objekta. Spremeni čas ali objekt.';
  if (code === '42501') return 'Za ta termin nimaš pravic.';
  if (code === 'PGRST116') return 'Termin se je spremenil. Zapri obrazec in ga ponovno odpri.';
  if (code === '23514')
    return 'Preveri čas, objekt in trenerja. Potrjeno povezavo z napovedjo je treba pred spremembo razvezati.';
  return 'Zapisa ni mogoče potrditi. Osveži urnik in preveri, ali je bila sprememba shranjena.';
}

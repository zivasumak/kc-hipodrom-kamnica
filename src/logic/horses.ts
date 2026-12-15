import type { Profile } from '../data/auth';
import type { Tables } from '../types/database.types';

export type Horse = Tables<'konji'>;
type Owner = Pick<Profile, 'role' | 'id'>;

export function canEditHorse(profile: Owner, horse: Pick<Horse, 'lastnik_id'>) {
  if (profile.role === 'vodja') return horse.lastnik_id === null;
  return (profile.role === 'clan' || profile.role === 'trener') && horse.lastnik_id === profile.id;
}

export function horseFields(
  values: Record<string, string>,
  horses: Pick<Horse, 'id' | 'boks'>[],
  currentId?: number,
) {
  const ime = values.ime.trim();
  if (!ime) return 'Vnesi ime konja.';

  const year = values.letnica_rojstva?.trim();
  const currentYear = new Date().getFullYear();
  if (year && (!/^[1-9]\d{3}$/.test(year) || Number(year) > currentYear))
    return `Vnesi štirimestno letnico rojstva do vključno ${currentYear}.`;

  const box = values.boks.trim();
  if (box && !/^([1-9]|10)$/.test(box)) return 'Izberi boks od 1 do 10 ali možnost Brez boksa.';
  const boks = box ? Number(box) : null;
  if (boks !== null && horses.some((h) => h.id !== currentId && h.boks === boks)) return boxTaken;

  return {
    ime,
    boks,
    pasma: values.pasma?.trim() || null,
    letnica_rojstva: year ? Number(year) : null,
    prehrana: values.prehrana?.trim() || null,
    navodila_izpust: values.navodila_izpust?.trim() || null,
    navodila_sprehajalka: values.navodila_sprehajalka?.trim() || null,
    kompatibilnost: values.kompatibilnost?.trim() || null,
    posebna_nega: values.posebna_nega?.trim() || null,
    opombe: values.opombe?.trim() || null,
  } satisfies Omit<Horse, 'id' | 'lastnik_id' | 'fotografija'>;
}

export const boxTaken = 'Boks je že zaseden. Izberi drugega ali možnost Brez boksa.';

import type { Profile } from '../data/auth';
import type { Tables } from '../types/database.types';

export type Box = Pick<Tables<'objekti'>, 'id' | 'ime' | 'oznaka'>;
export type Horse = Tables<'konji'> & { assigned: Box | null };
export type HorseFields = Omit<
  Tables<'konji'>,
  'id' | 'lastnik_id' | 'fotografija' | 'boks_id' | 'boks_vrsta'
>;
type Owner = Pick<Profile, 'role' | 'id'>;

export function canAssignBox(role: Profile['role']) {
  return role === 'vodja';
}

export function boxLabel(box: Box) {
  return box.oznaka ? box.ime + ' · ' + box.oznaka : box.ime;
}

export function horseBox(horse: Pick<Horse, 'assigned'>) {
  return horse.assigned ? boxLabel(horse.assigned) : 'Boks ni dodeljen';
}

export function availableBoxes(
  boxes: Box[],
  horses: Pick<Horse, 'id' | 'boks_id'>[],
  horseId: number,
) {
  const taken = new Set(horses.filter((h) => h.id !== horseId).map((h) => h.boks_id));
  return boxes.filter((box) => !taken.has(box.id));
}

export function assignmentText(horse: Pick<Horse, 'id' | 'ime'> | 'other' | null) {
  if (horse === 'other') return 'Dodeljen drugemu konju';
  return horse ? 'Dodeljen · ' + horse.ime + ' #' + horse.id : 'Nedodeljen';
}

export function groupBoxes(boxes: Box[]) {
  const stables = [
    { name: 'Hlev A', end: 4 },
    { name: 'Hlev B', end: 10 },
    { name: 'Hlev C', end: 16 },
    { name: 'Hlev D', end: 27 },
    { name: 'Hlev E', end: 35 },
  ].map((stable) => ({ ...stable, boxes: [] as Box[] }));
  const other = { name: 'Drugi boksi', boxes: [] as Box[] };

  for (const box of boxes) {
    const number = Number(/^b([1-9]\d*)$/.exec(box.oznaka ?? '')?.[1]);
    const stable = stables.find((s) => number <= s.end) ?? other;
    stable.boxes.push(box);
  }
  return other.boxes.length ? [...stables, other] : stables;
}

export function canEditHorse(profile: Owner, horse: Pick<Horse, 'lastnik_id'>) {
  if (profile.role === 'vodja') return horse.lastnik_id === null;
  return (profile.role === 'clan' || profile.role === 'trener') && horse.lastnik_id === profile.id;
}

export function horseFields(values: Record<string, string>) {
  const ime = values.ime.trim();
  if (!ime) return 'Vnesi ime konja.';

  const year = values.letnica_rojstva?.trim();
  const currentYear = new Date().getFullYear();
  if (year && (!/^[1-9]\d{3}$/.test(year) || Number(year) > currentYear))
    return `Vnesi štirimestno letnico rojstva do vključno ${currentYear}.`;

  return {
    ime,
    pasma: values.pasma?.trim() || null,
    letnica_rojstva: year ? Number(year) : null,
    prehrana: values.prehrana?.trim() || null,
    navodila_izpust: values.navodila_izpust?.trim() || null,
    navodila_sprehajalka: values.navodila_sprehajalka?.trim() || null,
    kompatibilnost: values.kompatibilnost?.trim() || null,
    posebna_nega: values.posebna_nega?.trim() || null,
    opombe: values.opombe?.trim() || null,
  } satisfies HorseFields;
}

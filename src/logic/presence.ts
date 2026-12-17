import type { Database } from '../types/database.types';

type Person = Database['public']['Functions']['pregled_prisotnosti_v2']['Returns'][number];

export function presenceView(id: string, rows: Person[]) {
  const mine = rows.find((person) => person.id === id);
  if (!mine) throw Error('Profil ni na voljo.');
  const visible = rows.filter((person) => person.aktiven && person.vidno);
  const active = new Set(visible.map((person) => person.id));
  if (mine.aktiven) active.add(id);
  return { mine, visible, total: mine.skupaj, active };
}

export function canHidePresence(role: string) {
  return role === 'clan' || role === 'trener';
}

export function attendanceLabel(total: number) {
  const n = total % 100;
  const noun =
    n === 1
      ? 'uporabnik'
      : n === 2
        ? 'uporabnika'
        : n === 3 || n === 4
          ? 'uporabniki'
          : 'uporabnikov';
  return total + ' ' + noun + ' na klubu';
}

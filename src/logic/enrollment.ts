export type HorseMode = 'lastni' | 'klubski';
export function choiceIssue(mode: HorseMode | undefined, own: number | null) {
  if (!mode) return 'Izberi lastnega ali klubskega konja.';
  if (mode === 'lastni' && !own) return 'Izberi enega od svojih konj.';
}
export type Choice = number | null;
export type Operation = 'prijava' | 'zelje' | 'odjava';
export const lateMessage =
  'Ker se odjavljate manj kot 24 ur pred začetkom termina, do vračila denarja niste upravičeni. Ali se vseeno želite odjaviti?';
export function isLate(start: string, now: number) {
  return Date.parse(start) - now < 24 * 3600000;
}
export function enrollmentIssue(
  start: string,
  free: number,
  op: Operation,
  a: Choice,
  b: Choice,
  now: number,
) {
  if (!(Date.parse(start) > now)) return 'Termin se je že začel.';
  if (op === 'prijava' && free <= 0) return 'Ni več prostih mest.';
  if (op !== 'odjava' && a !== null && a === b) return 'Izberi dva različna konja.';
}
export const errors: Record<string, string> = {
  P0907: 'Izberi lastnega ali klubskega konja in preveri lastništvo.',
  '23P01': 'Konj je že zaseden ali imaš takrat individualni trening.',
  P0703: 'Termin ni več na voljo.',
  P0704: lateMessage,
  P0705: 'Preveri izbiro klubskih konj.',
  P0706: 'Na ta termin si že prijavljen/a.',
  P0707: 'Ni več prostih mest.',
  P0708: 'Prijava se je spremenila. Osveži seznam.',
  '42501': 'Prijave so na voljo članom.',
};

export const tabs = ['Razpisani termini', 'Moje prijave', 'Individualni treningi'] as const;
export const filters = ['Vse', 'Treningi', 'Jahalna šola'] as const;
export function matchesTerm(
  row: { vrsta: 'trening' | 'jahalna_sola'; moja: number | null },
  tab: (typeof tabs)[number],
  filter: (typeof filters)[number],
) {
  return (
    tab !== tabs[2] &&
    (tab === tabs[0] || row.moja !== null) &&
    (filter === filters[0] || row.vrsta === (filter === filters[1] ? 'trening' : 'jahalna_sola'))
  );
}

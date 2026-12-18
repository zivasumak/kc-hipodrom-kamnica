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
  P0703: 'Termin ni več na voljo.',
  P0704: lateMessage,
  P0705: 'Preveri izbiro klubskih konj.',
  P0706: 'Na ta termin si že prijavljen/a.',
  P0707: 'Ni več prostih mest.',
  P0708: 'Prijava se je spremenila. Osveži seznam.',
  '42501': 'Prijave so na voljo članom.',
};

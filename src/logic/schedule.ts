import type { Session, Usage, Task } from '../types/demo';

export function clock(n: number) {
  return (
    String(Math.floor(n)).padStart(2, '0') + ':' + String(Math.round((n % 1) * 60)).padStart(2, '0')
  );
}
export function overlaps(a: Usage, b: Usage) {
  return a.day === b.day && a.id === b.id && a.start < b.end && b.start < a.end;
}
export function conflict(value: Session, sessions: Session[]) {
  return sessions.some(
    (s) => s.key !== value.key && overlaps(value, s) && (value.exclusive || s.exclusive),
  );
}
export function timeValue(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  return Number(value.slice(0, 2)) + Number(value.slice(3)) / 60;
}
export function assigned(t: Task) {
  return t.status !== 'Čaka na potrditev' && t.status !== 'Zavrnjeno';
}
export function stamp() {
  return new Date().toLocaleString('sl-SI');
}
export function initials(name: string) {
  return name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2);
}

import { counts } from './demo';
import { clock, overlaps } from '../logic/schedule';
import type { Interval } from '../types/club';
import type { Plan, Session } from '../types/demo';

export function getForecast(
  id: string,
  day: number,
  sessions: Session[],
  plans: Plan[],
): Interval[] {
  const values = counts[id as keyof typeof counts];
  return Array.from({ length: 48 }, (_, index) => {
    const start = index / 2;
    const window = { id, day, start, end: start + 0.5, key: '' };
    const active = sessions.filter((s) => overlaps(s, window));
    const session = active.find((s) => s.exclusive) ?? active[0];
    const base =
      values && start >= 14 && start < 19
        ? values[(index - 28 + day - 14 + values.length) % values.length]
        : 0;
    const visitors = plans.filter((p) => overlaps(p, window)).length;
    const count = base + visitors + active.reduce((sum, s) => sum + s.size, 0);
    return {
      time: clock(start),
      session: session && {
        name: active.map((s) => s.name).join(', '),
        exclusive: session.exclusive,
      },
      count,
    };
  });
}

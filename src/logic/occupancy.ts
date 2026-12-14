import type { Interval } from '../types/club';

export function occupancy(slot: Interval, capacity: number) {
  if (slot.session?.exclusive) return 'exclusive';
  if (slot.count > capacity) return 'over';
  return slot.count > 0 ? 'busy' : 'free';
}

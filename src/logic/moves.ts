import { clubClock, displayDay } from './occupancy.ts';
import { trainingEnd } from './training.ts';

export function durationOf(t: { zacetek: string; konec: string }) {
  // Časi brez odmika so ljubljanski. UTC uporabljamo samo kot koledarsko os.
  return String((Date.parse(t.konec + 'Z') - Date.parse(t.zacetek + 'Z')) / 60000);
}
export function localMinute(value: string) {
  return value.slice(0, 16).replace(' ', 'T');
}
export function moveLabel(value: string, duration: string) {
  const start = value.slice(11, 16);
  return displayDay(value.slice(0, 10)) + ' · ' + start + '–' + trainingEnd(start, duration);
}
export function moveStatus(t: { stanje: string; zacetek: string }, now: Date) {
  if (t.stanje !== 'čaka') return t.stanje;
  const { day, minutes } = clubClock(now);
  const start = Number(t.zacetek.slice(11, 13)) * 60 + Number(t.zacetek.slice(14, 16));
  return t.zacetek.slice(0, 10) < day || (t.zacetek.startsWith(day) && start <= minutes)
    ? 'potekel'
    : 'čaka';
}

export function canPropose(start: string, now: Date) {
  const limit = new Date(now.getTime() + 7200000);
  const { day, minutes } = clubClock(limit);
  const cutoff =
    day +
    'T' +
    String(Math.floor(minutes / 60)).padStart(2, '0') +
    ':' +
    String(minutes % 60).padStart(2, '0');
  return (
    localMinute(start) > cutoff ||
    (localMinute(start) === cutoff && !limit.getUTCSeconds() && !limit.getUTCMilliseconds())
  );
}
export const deadlineMessage =
  'Prestavitev lahko predlagaš najpozneje dve uri pred začetkom treninga.';

import type { Profile } from '../data/auth';
import type { Tables } from '../types/database.types';
import { timeValue } from './schedule.ts';

export type Task = Tables<'opravila'> & { performer: string | null };
export type TaskFields = Pick<Task, 'konj_id' | 'vrsta' | 'datum' | 'predvideni_cas' | 'navodila'>;

export const taskTypes: Record<string, string> = {
  hranjenje: 'Hranjenje',
  ciscenje_boksa: 'Čiščenje boksa',
  izpust: 'Izpust',
  sprehajalka: 'Sprehajalka',
  krtacenje: 'Krtačenje',
  posebna_nega: 'Posebna nega',
  drugo: 'Drugo',
};

export const taskStatuses: Record<string, string> = {
  nacrtovano: 'Načrtovano',
  opravljeno: 'Opravljeno',
  preklicano: 'Preklicano',
};

export const requestStatuses: Record<string, string> = {
  caka_na_potrditev: 'Čaka na potrditev',
  potrjeno: 'Potrjeno',
  zavrnjeno: 'Zavrnjeno',
};

export function canRequest(profile: Pick<Profile, 'role' | 'id'>, owner: string | null) {
  return (profile.role === 'clan' || profile.role === 'trener') && owner === profile.id;
}

export function canDecide(role: Profile['role'], status: string) {
  return role === 'vodja' && status === 'caka_na_potrditev';
}

// Drugi dotik lahko prispe, še preden se gumb na zaslonu onemogoči.
export async function saveOnce(
  saving: { current: boolean },
  action: () => Promise<void>,
  success: () => void,
  setBusy: (busy: boolean) => void,
) {
  if (saving.current) return;
  saving.current = true;
  setBusy(true);
  try {
    await action();
    success();
  } finally {
    saving.current = false;
    setBusy(false);
  }
}

export function eventTime(value: string) {
  return new Date(value).toLocaleString('sl-SI');
}

// DATE in TIME sta lokalni koledarski vrednosti. Le časi dogodkov vsebujejo časovni pas.
export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function displayDate(date: string) {
  return date.split('-').reverse().join('.');
}

export function shiftDay(day: string, offset: number) {
  const date = new Date(day + 'T12:00:00');
  date.setDate(date.getDate() + offset);
  return localDate(date);
}

export function taskRange(filter: string, today = localDate()) {
  if (filter === 'Ta teden') {
    const weekday = new Date(today + 'T12:00:00').getDay() || 7;
    return { from: shiftDay(today, 1 - weekday), to: shiftDay(today, 7 - weekday) };
  }
  const day = filter === 'Jutri' ? shiftDay(today, 1) : today;
  return { from: day, to: day };
}

export function parseDate(value: string) {
  if (!/^\d{2}\.\d{2}\.[1-9]\d{3}$/.test(value)) return null;
  const day = value.split('.').reverse().join('-');
  return localDate(new Date(day + 'T12:00:00')) === day ? day : null;
}

export function taskFields(values: Record<string, string>, horses: { id: number }[]) {
  const horse = horses.find((h) => String(h.id) === values.konj_id);
  if (!horse) return 'Izberi konja.';
  if (!Object.keys(taskTypes).includes(values.vrsta)) return 'Izberi vrsto opravila.';
  const datum = parseDate(values.datum);
  if (!datum) return 'Vnesi veljaven datum v obliki DD.MM.LLLL.';
  if (!Number.isFinite(timeValue(values.predvideni_cas))) return 'Vnesi čas v obliki HH:MM.';
  const navodila = values.navodila?.trim();
  if (!navodila) return 'Vnesi navodila.';
  return {
    konj_id: horse.id,
    vrsta: values.vrsta,
    datum,
    predvideni_cas: values.predvideni_cas,
    navodila,
  } satisfies TaskFields;
}

type Scheduled = Pick<Task, 'datum' | 'predvideni_cas' | 'id'>;

export function chronological(a: Scheduled, b: Scheduled) {
  return (
    a.datum.localeCompare(b.datum) ||
    a.predvideni_cas.localeCompare(b.predvideni_cas) ||
    a.id - b.id
  );
}

export function taskProgress(tasks: Pick<Task, 'status'>[]) {
  const done = tasks.filter((t) => t.status === 'opravljeno').length;
  const pending = tasks.filter((t) => t.status === 'nacrtovano').length;
  const total = done + pending;
  return { done, pending, total, percent: total ? Math.round((100 * done) / total) : 0 };
}

export function taskActions(
  profile: Pick<Profile, 'role' | 'id'>,
  owner: string | null,
  status: string,
) {
  const planned = status === 'nacrtovano';
  const manager = profile.role === 'vodja';
  const mine = (profile.role === 'clan' || profile.role === 'trener') && owner === profile.id;
  return {
    note: planned && mine,
    edit: planned && manager,
    cancel: planned && (mine || manager),
    complete: planned && (manager || profile.role === 'konjar'),
  };
}

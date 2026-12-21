import { supabase } from './supabase';
import { trainingFields, trainingError, type Draft, type Training } from '../logic/training';

export async function loadSchedule(day: string, signal: AbortSignal) {
  const [rows, places, riders, trainers, pairs] = await Promise.all([
    supabase
      .from('organizirani_termini')
      .select('*')
      .eq('datum', day)
      .order('zacetek')
      .order('id')
      .abortSignal(signal),
    supabase
      .from('objekti')
      .select('id,ime,kapaciteta')
      .eq('casovni', true)
      .in('oznaka', ['mala', 'velika', 'lonza'])
      .order('ime')
      .abortSignal(signal),
    supabase.rpc('sola_seznam', { d: day }).abortSignal(signal),
    supabase.rpc('trenerji_terminov').abortSignal(signal),
    supabase.rpc('a09_izbira').abortSignal(signal),
  ]);
  if (!riders.data || !rows.data || !places.data || !trainers.data)
    throw Error('Urnik ni na voljo.');
  return {
    day,
    riders: riders.data,
    rows: rows.data,
    places: places.data,
    trainers: trainers.data,
    pairs: pairs.data,
  };
}
export type Schedule = Awaited<ReturnType<typeof loadSchedule>>;

export async function writeTraining(draft: Draft, original?: Training, remove = false) {
  const table = supabase.from('organizirani_termini');
  const { clan_id, konj_id, ...base } = trainingFields(draft);
  const fields =
    original?.clan_id || clan_id
      ? { ...base, clan_id, konj_id: original?.clan_id === clan_id ? original.konj_id : konj_id }
      : base;
  // Prvotne vrednosti preprečijo prepis spremembe druge naprave.
  const query = original
    ? (remove ? table.delete() : table.update(fields)).match({
        id: original.id,
        ...(original.revizija && { revizija: original.revizija }),
        datum: original.datum,
        zacetek: original.zacetek,
        konec: original.konec,
        objekt_id: original.objekt_id,
        trener_id: original.trener_id,
        vrsta: original.vrsta,
        ekskluzivno: original.ekskluzivno,
      })
    : table.insert(fields);
  if (original) {
    if (original.stevilo_udelezencev === null) query.is('stevilo_udelezencev', null);
    else query.eq('stevilo_udelezencev', original.stevilo_udelezencev);
    if (original.stevilo_konj === null) query.is('stevilo_konj', null);
    else query.eq('stevilo_konj', original.stevilo_konj);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const { error } = await query.select('id').abortSignal(controller.signal).single();
    if (error) throw Error(trainingError(error.code, error.message));
  } finally {
    clearTimeout(timer);
  }
}

export type Rider = Schedule['riders'][number];

export async function assignHorse(row: Rider, konj: number | null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const { error } = await supabase
      .rpc('sola_dodeli', {
        vpis: row.vpis,
        konj,
        prejsnji: row.dodeljen,
      })
      .abortSignal(controller.signal);
    if (!error) return;
    const messages: Record<string, string> = {
      '23P01': 'Konj je že zaseden. Izberi drugega.',
      '42501': 'Preveri pravice in veljavnost prijave.',
      P0703: 'Termin se je že začel.',
      P0708: 'Prijava se je spremenila. Preveri dodelitev.',
      P0801: 'Izberi klubskega konja.',
    };
    throw Error(messages[error.code] ?? 'Preveri povezavo in osveži seznam.');
  } finally {
    clearTimeout(timer);
  }
}

import { supabase } from './supabase';
import { errors, type Choice, type HorseMode, type Operation } from '../logic/enrollment';
export async function lessons(signal: AbortSignal) {
  const { data, error } = await supabase.rpc('razpisani_termini').abortSignal(signal);
  if (error) throw error;
  return data;
}
export type Lesson = Awaited<ReturnType<typeof lessons>>[number];
export async function schoolHorses(signal: AbortSignal) {
  const { data, error } = await supabase.rpc('sola_konji').abortSignal(signal);
  if (error) throw error;
  return data;
}
export async function ownedHorses(owner: string, signal: AbortSignal) {
  const { data, error } = await supabase
    .from('konji')
    .select('id,ime,fotografija')
    .eq('lastnik_id', owner)
    .order('ime')
    .abortSignal(signal);
  if (error) throw error;
  return data;
}
export type Pony = Awaited<ReturnType<typeof schoolHorses>>[number];
export async function enroll(
  row: Lesson,
  dejanje: Operation,
  a: Choice,
  b: Choice,
  potrdi: boolean,
  nacin?: HorseMode,
  lasten?: number,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const { error } = await supabase
      .rpc('sola_vpis', { termin: row.id, vpis: row.moja, dejanje, a, b, potrdi, nacin, lasten })
      .abortSignal(controller.signal);
    if (error)
      throw Error(
        errors[error.code] || 'Spremembe ni mogoče potrditi. Preveri povezavo in osveži seznam.',
      );
  } finally {
    clearTimeout(timer);
  }
}

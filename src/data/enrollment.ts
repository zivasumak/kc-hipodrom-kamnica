import { supabase } from './supabase';
import { errors, type Choice, type Operation } from '../logic/enrollment';
export async function lessons(signal: AbortSignal) {
  const { data, error } = await supabase.rpc('sola_termini').abortSignal(signal);
  if (error) throw error;
  return data;
}
export type Lesson = Awaited<ReturnType<typeof lessons>>[number];
export async function schoolHorses(signal: AbortSignal) {
  const { data, error } = await supabase.rpc('sola_konji').abortSignal(signal);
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
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const { error } = await supabase
      .rpc('sola_vpis', { termin: row.id, vpis: row.moja, dejanje, a, b, potrdi })
      .abortSignal(controller.signal);
    if (error)
      throw Error(
        errors[error.code] || 'Spremembe ni mogoče potrditi. Preveri povezavo in osveži seznam.',
      );
  } finally {
    clearTimeout(timer);
  }
}

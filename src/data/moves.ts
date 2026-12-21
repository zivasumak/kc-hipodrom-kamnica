import { canPropose, deadlineMessage } from '../logic/moves';
import { supabase } from './supabase';
import { useMapResource } from './useMapResource';
import type { Tables } from '../types/database.types';
import { trainingError } from '../logic/training';

async function readMoves(signal: AbortSignal) {
  const [entries, requests] = await Promise.all([
    supabase.rpc('a09_urnik').abortSignal(signal),
    supabase
      .from('pregled_prestavitev')
      .select('*')
      .order('id', { ascending: false })
      .abortSignal(signal),
  ]);
  if (!entries.data || !requests.data) throw Error('Prestavitve niso na voljo.');
  return { entries: entries.data, requests: requests.data };
}
export type Individual = Awaited<ReturnType<typeof readMoves>>['entries'][number];
export type Move = Tables<'pregled_prestavitev'>;
export function useMoves() {
  return useMapResource(readMoves, 0);
}

export async function propose(t: Individual, termini: string[], razlog: string, preveri = false) {
  if (!canPropose(t.zacetek, new Date())) throw Error(deadlineMessage);
  const { error } = await supabase.rpc('a09_predlagaj', {
    tid: t.termin,
    rev: t.rev,
    termini,
    razlog,
    preveri,
  });
  if (error) throw Error(moveError(error.code));
}
export async function answer(zid: number, dejanje: 'umik' | 'zavrni' | 'potrdi', izbira?: string) {
  const { error } = await supabase.rpc('a09_odgovor', { zid, dejanje, izbira });
  if (error) throw Error(moveError(error.code));
}
function moveError(code: string) {
  const messages: Record<string, string> = {
    P0901: 'Izberi drugačen prihodnji termin med 05.00 in 24.00.',
    P0904: deadlineMessage,
    P0905: 'Zahtevek je že rešen ali je potekel.',
    '23505': 'Za trening že obstaja odprt zahtevek.',
    '42501': 'Preveri pravice in osveži podatke o treningu.',
  };
  if (['P0903', '23P01', 'P0401'].includes(code))
    return 'Termin ni več na voljo. Preveri čas, objekt, trenerja, člana in konja ali izberi drugo možnost.';
  return messages[code] ?? trainingError(code);
}

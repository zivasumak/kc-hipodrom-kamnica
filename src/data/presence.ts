import { presenceView } from '../logic/presence';
import { supabase } from './supabase';

export async function readPresence(id: string, signal: AbortSignal) {
  const { data, error } = await supabase.rpc('pregled_prisotnosti_v2').abortSignal(signal);
  if (error || !data) throw Error('Profil ni na voljo.');
  return presenceView(id, data);
}
export type PresenceState = Awaited<ReturnType<typeof readPresence>>;

export async function changePresence(
  mine: PresenceState['mine'],
  action: 'attendance' | 'visibility',
  signal: AbortSignal,
) {
  const result =
    action === 'attendance'
      ? await supabase
          .rpc('oznaci_prisotnost', { p_prihod: !mine.aktiven, p_verzija: mine.verzija })
          .abortSignal(signal)
      : await supabase
          .from('uporabniki')
          .update({ vidna_prisotnost: !mine.vidno })
          .eq('id', mine.id)
          .select('id')
          .abortSignal(signal)
          .single();
  if (result.error) throw result.error;
}

export async function readHistory(id: string, signal: AbortSignal) {
  const { data, error } = await supabase
    .from('prisotnosti')
    .select('id,prihod,odhod')
    .eq('uporabnik_id', id)
    .order('prihod', { ascending: false })
    .limit(20)
    .abortSignal(signal);
  if (error) throw error;
  return data;
}

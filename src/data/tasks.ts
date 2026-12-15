import { chronological, taskProgress, type TaskFields } from '../logic/tasks';
import type { Profile } from './auth';
import { supabase } from './supabase';

async function loadNames(ids?: string[]) {
  const query = supabase.rpc('imena_pri_opravilih');
  if (ids) query.in('id', ids);
  const { data, error } = await query;
  if (error) throw error;
  return new Map(data.map((person) => [person.id, person.ime.trim()]));
}

export async function loadTasks(from: string, to: string) {
  // RLS omeji seznam na opravila vidnih konj.
  const { data, error } = await supabase
    .from('opravila')
    .select()
    .gte('datum', from)
    .lte('datum', to);
  if (error) throw error;

  const names = data.some((task) => task.opravil_id) ? await loadNames() : null;
  return data.sort(chronological).map((task) => ({
    ...task,
    performer: task.opravil_id ? names?.get(task.opravil_id) || 'Ime ni na voljo' : null,
  }));
}

export async function loadProgress(day: string) {
  const { data, error } = await supabase.from('opravila').select('status').eq('datum', day);
  if (error) throw error;
  return taskProgress(data);
}

function taskArgs(fields: TaskFields) {
  return {
    p_vrsta: fields.vrsta,
    p_datum: fields.datum,
    p_predvideni_cas: fields.predvideni_cas,
    p_navodila: fields.navodila,
  };
}

export async function saveTask(fields: TaskFields, id?: number) {
  const args = taskArgs(fields);
  const { error } =
    id === undefined
      ? await supabase.rpc('ustvari_opravilo', { ...args, p_konj_id: fields.konj_id })
      : await supabase.rpc('uredi_opravilo', { ...args, p_opravilo_id: id });
  if (error) throw error;
}

export async function submitRequest(fields: TaskFields) {
  const { error } = await supabase.rpc('oddaj_zahtevek', {
    ...taskArgs(fields),
    p_konj_id: fields.konj_id,
  });
  if (error) throw error;
}

export async function loadRequests(profile: Profile, page: number) {
  if (profile.role === 'konjar') return { rows: [], hasMore: false };
  const manager = profile.role === 'vodja';
  const size = 25;
  // RLS preveri pravice tudi pri neposrednem dostopu do tabele.
  const query = supabase
    .from('zahtevki_opravil')
    .select('*, konji(ime)', { count: 'exact' })
    .order('odloceno_ob', { ascending: false, nullsFirst: true })
    .order('ustvarjeno_ob', { ascending: false })
    .order('id', { ascending: false })
    .range(page * size, (page + 1) * size - 1);
  if (!manager) query.eq('predlagatelj_id', profile.id);
  const { data, error, count } = await query;
  if (error) throw error;
  const names = manager && data.length ? await loadNames(data.map((r) => r.predlagatelj_id)) : null;
  const rows = data.map((request) => ({
    ...request,
    horse: (request.konji?.ime || 'Konj') + ' #' + request.konj_id,
    proposer: manager ? names?.get(request.predlagatelj_id) || 'Ime ni na voljo' : null,
  }));
  return { rows, hasMore: (page + 1) * size < (count ?? 0) };
}

export async function pendingRequestCount() {
  const { count, error } = await supabase
    .from('zahtevki_opravil')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'caka_na_potrditev');
  if (error) throw error;
  return count;
}

export async function decideRequest(id: number, approve: boolean) {
  const { error } = await supabase.rpc('odloci_o_zahtevku', {
    p_zahtevek_id: id,
    p_potrdi: approve,
  });
  if (error) throw error;
}

export async function saveNote(id: number, note: string) {
  const { error } = await supabase.rpc('shrani_opombo_lastnika', {
    p_opravilo_id: id,
    p_opomba: note.trim(),
  });
  if (error) throw error;
}

export async function cancelTask(id: number) {
  const { error } = await supabase.rpc('preklici_opravilo', { p_opravilo_id: id });
  if (error) throw error;
}

export async function completeTask(id: number) {
  const { error } = await supabase.rpc('zakljuci_opravilo', { p_opravilo_id: id });
  if (error) throw error;
}

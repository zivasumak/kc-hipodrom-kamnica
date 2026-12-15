import { chronological, taskProgress, type TaskFields } from '../logic/tasks';
import { supabase } from './supabase';

export async function loadTasks(from: string, to: string) {
  // RLS omeji seznam na opravila vidnih konj.
  const { data, error } = await supabase
    .from('opravila')
    .select()
    .gte('datum', from)
    .lte('datum', to);
  if (error) throw error;

  const names = new Map<string, string>();
  if (data.some((task) => task.opravil_id)) {
    const result = await supabase.rpc('imena_pri_opravilih');
    if (result.error) throw result.error;
    for (const person of result.data) names.set(person.id, person.ime.trim());
  }
  return data.sort(chronological).map((task) => ({
    ...task,
    performer: task.opravil_id ? names.get(task.opravil_id) || 'Ime ni na voljo' : null,
  }));
}

export async function loadProgress(day: string) {
  const { data, error } = await supabase.from('opravila').select('status').eq('datum', day);
  if (error) throw error;
  return taskProgress(data);
}

export async function saveTask(fields: TaskFields, id?: number) {
  const args = {
    p_vrsta: fields.vrsta,
    p_datum: fields.datum,
    p_predvideni_cas: fields.predvideni_cas,
    p_navodila: fields.navodila,
  };
  const { error } =
    id === undefined
      ? await supabase.rpc('ustvari_opravilo', { ...args, p_konj_id: fields.konj_id })
      : await supabase.rpc('uredi_opravilo', { ...args, p_opravilo_id: id });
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

import { supabase } from './supabase';
import { capacityWarning, facilityChanges, type Facility } from '../logic/facilities';
import type { Role } from '../types/demo';

export async function loadFacilities(signal: AbortSignal) {
  const { data, error } = await supabase
    .from('objekti')
    .select('id,ime,vrsta,casovni,kapaciteta,oznaka')
    .order('id')
    .abortSignal(signal);
  if (error || !data) throw Error('Objektov ni mogoče naložiti.');
  return data;
}

async function timed<T>(run: (signal: AbortSignal) => Promise<T>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export async function saveFacility(
  role: Role,
  item: Facility,
  name: string,
  capacity: string,
  confirm: (warning: string) => Promise<boolean>,
) {
  const fields = facilityChanges(role, item, name, capacity);
  if (fields.kapaciteta !== undefined && fields.kapaciteta < item.kapaciteta) {
    const peak = await timed(async (signal) => {
      const { error, data } = await supabase
        .rpc('vrh_objekta', { p_objekt_id: item.id })
        .abortSignal(signal);
      if (error || data === null) throw Error('Zasedenosti ni mogoče preveriti. Poskusi znova.');
      return data;
    });
    const warning = capacityWarning(peak, fields.kapaciteta);
    if (warning && !(await confirm(warning))) return null;
  }
  return timed(async (signal) => {
    // Pri sočasnem urejanju se mora prvotno ime in kapaciteta še ujemati.
    const { error, data } = await supabase
      .from('objekti')
      .update(fields)
      .match({ id: item.id, ime: item.ime, kapaciteta: item.kapaciteta })
      .select('ime')
      .abortSignal(signal)
      .maybeSingle();
    if (error?.code === '23505') throw Error('To ime je že v uporabi. Izberi drugo ime.');
    if (error) throw Error('Shranjevanje ni potrjeno. Preveri povezavo in poskusi znova.');
    if (!data) throw Error('Objekt se je spremenil ali nimaš pravic. Ponovno odpri objekt.');
    return data.ime;
  });
}

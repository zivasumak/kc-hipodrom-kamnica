import { supabase } from './supabase';
import type { Visit, Use } from '../logic/visits';
export async function loadVisits(id: string, days: string[]) {
  const [plans, horses] = await Promise.all([
    supabase
      .from('dnevni_nacrti')
      .select(
        'datum,predvideni_prihod,predvideni_odhod,napovedi_uporabe(objekt_id,zacetek,konec,konj_id)',
      )
      .eq('uporabnik_id', id)
      .in('datum', days),
    supabase.from('konji').select('id,ime').eq('lastnik_id', id).order('ime'),
  ]);
  if (!plans.data || !horses.data) throw Error('Nalaganje');
  const visits: Record<string, Visit> = {};
  for (const p of plans.data) {
    const uses: Use[] = [];
    for (const n of p.napovedi_uporabe) {
      const a = n.zacetek.slice(0, 5),
        b = n.konec.slice(0, 5);
      let row = uses.find((u) => u.place === n.objekt_id && u.a === a && u.b === b);
      if (!row) {
        row = { place: n.objekt_id, a, b, horses: [] };
        uses.push(row);
      }
      if (n.konj_id) row.horses.push(n.konj_id);
    }
    visits[p.datum] = {
      arrival: p.predvideni_prihod.slice(0, 5),
      departure: p.predvideni_odhod.slice(0, 5),
      uses,
    };
  }
  return { visits, horses: horses.data };
}
export async function saveVisit(day: string, visit: Visit | false) {
  const { error } = await supabase.rpc('shrani_obisk', { p_datum: day, p_obisk: visit });
  if (error)
    throw Error(
      error.code === 'P0001'
        ? error.message
        : 'Zapis ni potrjen. Preveri povezavo in poskusi znova.',
    );
}

export async function readReservations(day: string, signal?: AbortSignal) {
  const controller = signal ? undefined : new AbortController();
  const timer = controller && setTimeout(() => controller.abort(), 15000);
  try {
    const { data, error } = await supabase
      .rpc('rezervacije_objektov', { p_datum: day })
      .abortSignal(signal ?? controller!.signal);
    if (error || !data)
      throw Error('Rezervacij ni mogoče preveriti. Preveri povezavo in poskusi znova.');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { canEditHorse, type Horse, type HorseFields } from '../logic/horses';
import type { Profile } from './auth';
import { supabase } from './supabase';

const photos = supabase.storage.from('fotografije-konj');
const horseColumns = '*, assigned:objekti(id, ime, oznaka)';

export async function horseCount() {
  const { count } = await supabase.from('konji').select('id', { count: 'exact', head: true });
  return count;
}

export async function loadHorses() {
  // RLS glede na prijavljeno osebo vrne samo dovoljene vrstice.
  const { data, error } = await supabase
    .from('konji')
    .select(horseColumns)
    .order('ime')
    .order('id');
  if (error) throw error;
  return data;
}

export async function loadBoxes() {
  const { data, error } = await supabase
    .from('objekti')
    .select('id, ime, oznaka')
    .eq('vrsta', 'boks');
  if (error) throw error;
  const order = new Intl.Collator('sl', { numeric: true });
  return data.sort((a, b) => order.compare(a.oznaka ?? a.ime, b.oznaka ?? b.ime));
}

export async function loadBoxHorse(boxId: number) {
  const { data, error } = await supabase
    .from('konji')
    .select('id, ime')
    .eq('boks_id', boxId)
    .maybeSingle();
  if (error) throw error;
  if (data) return data;

  // RLS lahko skrije tujega konja, zato preverimo samo obstoj dodelitve.
  const status = await supabase.rpc('boks_dodeljen', { p_boks_id: boxId });
  if (status.error) throw status.error;
  if (typeof status.data !== 'boolean') throw new Error('Manjka status boksa.');
  return status.data ? ('other' as const) : null;
}

export async function assignBox(horseId: number, boxId: number | null) {
  const { error } = await supabase.rpc('dodeli_boks', {
    p_konj_id: horseId,
    p_boks_id: boxId ?? undefined,
  });
  if (!error) return;
  if (error.code === '23505')
    throw new Error('Izbrani boks je že dodeljen drugemu konju. Izberi drug boks.');
  if (error.code === '23503') throw new Error('Izbrani boks ne obstaja več ali ni boks.');
  if (error.code === 'P0002') throw new Error('Konj ne obstaja več.');
  if (error.code === '42501') throw new Error('Bokse lahko dodeljuje samo vodja.');
  throw new Error('Dodelitve ni mogoče potrditi. Preveri povezavo in osveži podatke.');
}

export async function saveHorse(profile: Profile, fields: HorseFields, horse?: Horse) {
  const owner = profile.role === 'vodja' ? null : profile.id;
  if (!canEditHorse(profile, horse ?? { lastnik_id: owner }))
    throw new Error('Za shranjevanje tega konja nimaš pravic.');

  const table = supabase.from('konji');
  const query = horse
    ? table.update(fields).eq('id', horse.id)
    : table.insert({ ...fields, lastnik_id: owner });
  const { data, error } = await query.select(horseColumns).single();
  if (error) throw new Error('Shranjevanje ni uspelo. Preveri povezavo in poskusi znova.');
  return data;
}

function photoPath(id: number) {
  return `${id}/fotografija`;
}

export async function savePhoto(horse: Horse, asset: ImagePickerAsset) {
  const path = photoPath(horse.id);
  const file = asset.file ?? new File(asset.uri);
  const { error } = await photos.upload(path, await file.arrayBuffer(), {
    contentType: asset.mimeType || file.type,
    upsert: true,
    cacheControl: '0',
  });
  if (error) throw error;
  if (horse.fotografija === path) return;

  const result = await supabase
    .from('konji')
    .update({ fotografija: path })
    .eq('id', horse.id)
    .select('id')
    .single();
  if (result.error) throw result.error;
}

export async function photoUrl(horse: Pick<Horse, 'id' | 'fotografija'>) {
  if (horse.fotografija !== photoPath(horse.id)) throw new Error('Neveljavna pot fotografije.');
  const { data, error } = await photos.createSignedUrl(horse.fotografija, 300);
  if (error) throw error;
  return data.signedUrl;
}

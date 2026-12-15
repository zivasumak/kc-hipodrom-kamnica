import { File } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { boxTaken, canEditHorse, type Horse } from '../logic/horses';
import type { Profile } from './auth';
import { supabase } from './supabase';

const photos = supabase.storage.from('fotografije-konj');

export async function horseCount() {
  const { count } = await supabase.from('konji').select('id', { count: 'exact', head: true });
  return count;
}

export async function loadHorses() {
  // RLS glede na prijavljeno osebo vrne samo dovoljene vrstice.
  const { data, error } = await supabase.from('konji').select().order('ime').order('id');
  if (error) throw error;
  return data;
}

export async function saveHorse(
  profile: Profile,
  fields: Omit<Horse, 'id' | 'lastnik_id' | 'fotografija'>,
  horse?: Horse,
) {
  const owner = profile.role === 'vodja' ? null : profile.id;
  if (!canEditHorse(profile, horse ?? { lastnik_id: owner }))
    throw new Error('Za shranjevanje tega konja nimaš pravic.');

  const table = supabase.from('konji');
  const query = horse
    ? table.update(fields).eq('id', horse.id)
    : table.insert({ ...fields, lastnik_id: owner });
  const { data, error } = await query.select().single();
  // Boks je lahko zaseden tudi s konjem, ki ga lastnik ne vidi.
  if (error?.code === '23505') throw new Error(boxTaken);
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

export async function photoUrl(horse: Horse) {
  if (horse.fotografija !== photoPath(horse.id)) throw new Error('Neveljavna pot fotografije.');
  const { data, error } = await photos.createSignedUrl(horse.fotografija, 300);
  if (error) throw error;
  return data.signedUrl;
}

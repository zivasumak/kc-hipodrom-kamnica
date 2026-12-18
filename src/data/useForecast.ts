import { readReservations } from './visits';
import type { Reservation } from '../logic/visits';
import { useCallback } from 'react';
import { useMapResource } from './useMapResource';
import { supabase } from './supabase';
import { parsePlace, type Place } from '../logic/occupancy';

type Snapshot = {
  day: string;
  preview?: string;
  places?: Place[];
  reservations?: Reservation[];
  error?: boolean;
};

export function useForecast(day: string, preview?: string) {
  const load = useCallback(
    async (signal: AbortSignal): Promise<Snapshot> => {
      const [{ data, error }, reservations] = await Promise.all([
        supabase
          .rpc('pregled_zasedenosti_v2', {
            p_datum: day,
            p_osnutek: preview ? JSON.parse(preview) : undefined,
          })
          .abortSignal(signal),
        preview === undefined ? undefined : readReservations(day, signal),
      ]);

      if (error || !data) throw Error('RPC');
      return { day, preview, reservations, places: data.map(parsePlace) };
    },
    [day, preview],
  );
  const { snapshot, live, refresh } = useMapResource(load, preview ? 250 : undefined);
  const result = snapshot === null ? { day, preview, error: true } : snapshot;
  return {
    pending: result?.preview !== preview,
    snapshot: result?.day === day ? result : undefined,
    live,
    refresh,
  };
}

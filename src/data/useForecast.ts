import { readReservations } from './visits';
import type { Reservation } from '../logic/visits';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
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
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [live, setLive] = useState(false);
  const [attempt, retry] = useState(0);
  const [connection, reconnect] = useState(0);
  const connected = useRef(false);
  const invalidate = useRef<(ms: number) => void>(() => {});

  // Ena naročnina za vse datume. Signal ne vsebuje podatkov načrta.
  useEffect(() => {
    let stopped = false;
    let recovery: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel('a01-' + Math.random() + Date.now() + '-' + connection)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tloris_signal' }, () =>
        invalidate.current(180),
      )
      .subscribe((state) => {
        if (stopped) return;
        connected.current = state === 'SUBSCRIBED';
        setLive(connected.current);
        clearTimeout(recovery);
        // Po ponovnem priklopu preberemo tudi spremembe med prekinitvijo.
        if (connected.current) invalidate.current(0);
        else {
          invalidate.current(1000);
          // Če samodejna obnova kanala ne uspe, ga ustvarimo na novo.
          recovery = setTimeout(() => reconnect((n) => n + 1), 30000);
        }
      });
    return () => {
      stopped = true;
      clearTimeout(recovery);
      connected.current = false;
      void supabase.removeChannel(channel);
    };
  }, [connection]);

  useEffect(() => {
    let stopped = false;
    let request: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let active = AppState.currentState !== 'background';
    function schedule(ms: number) {
      clearTimeout(timer);
      if (active && !stopped) timer = setTimeout(read, ms);
    }
    async function read() {
      if (!active || stopped) return;
      request?.abort();
      const current = new AbortController();
      request = current;
      const timeout = setTimeout(() => current.abort(), 15000);
      let failed = false;
      try {
        const [{ data, error }, reservations] = await Promise.all([
          supabase
            .rpc('pregled_zasedenosti_v2', {
              p_datum: day,
              p_osnutek: preview ? JSON.parse(preview) : undefined,
            })
            .abortSignal(current.signal),
          preview === undefined ? undefined : readReservations(day, current.signal),
        ]);
        if (stopped || current !== request) return;
        if (error || !data) throw Error('RPC');
        setSnapshot({ day, preview, reservations, places: data.map(parsePlace) });
      } catch {
        if (stopped || current !== request) return;
        setSnapshot({ day, preview, error: true });
        failed = true;
      } finally {
        clearTimeout(timeout);
        if (current === request && !stopped && (failed || !connected.current)) schedule(30000);
      }
    }
    invalidate.current = schedule;
    schedule(preview ? 250 : connected.current ? 0 : 800);
    const listener = AppState.addEventListener('change', (state) => {
      active = state === 'active';
      if (active) schedule(0);
      else clearTimeout(timer);
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
      request?.abort();
      listener.remove();
    };
  }, [day, attempt, preview]);
  return {
    pending: snapshot?.preview !== preview,
    snapshot: snapshot?.day === day ? snapshot : undefined,
    live,
    refresh: () => {
      setSnapshot(undefined);
      retry((i) => i + 1);
    },
  };
}

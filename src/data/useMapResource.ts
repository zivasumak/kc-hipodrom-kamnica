import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from './supabase';

// Skupna naročnina in obnova po prekinitvi za podatke, ki jih spreminja tloris_signal.
export function useMapResource<T>(load: (signal: AbortSignal) => Promise<T>, delay?: number) {
  const [snapshot, setSnapshot] = useState<T | null>();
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
        const data = await load(current.signal);
        if (!stopped && current === request) setSnapshot(data);
      } catch {
        if (stopped || current !== request) return;
        setSnapshot(null);
        failed = true;
      } finally {
        clearTimeout(timeout);
        if (current === request && !stopped && (failed || !connected.current)) schedule(30000);
      }
    }
    invalidate.current = schedule;
    schedule(delay ?? (connected.current ? 0 : 800));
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
  }, [load, attempt, delay]);
  return {
    snapshot,
    live,
    refresh: () => {
      setSnapshot(undefined);
      retry((n) => n + 1);
    },
  };
}

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from './supabase';
import { changePresence, readPresence, type PresenceState } from './presence';

export function useClubPresence(id: string) {
  const [state, setState] = useState<PresenceState | null>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const write = useRef<AbortController | null>(null);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const next = await readPresence(id, controller.signal);
      if (request.current === controller) setState(next);
    } catch {
      if (request.current === controller) setState(null);
    } finally {
      clearTimeout(timer);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      clearTimeout(timer);
      if (active && AppState.currentState !== 'background') timer = setTimeout(refresh, 100);
    }
    const channel = supabase
      .channel('presence-' + id + '-' + Date.now())
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'prisotnost_signal' },
        schedule,
      )
      .subscribe(schedule);
    schedule();
    const fallback = setInterval(() => {
      if (AppState.currentState === 'active') void refresh();
    }, 30000);
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'active') void refresh();
      else {
        clearTimeout(timer);
        request.current?.abort();
        request.current = null;
        setState(undefined);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
      clearInterval(fallback);
      listener.remove();
      request.current?.abort();
      request.current = null;
      write.current?.abort();
      write.current = null;
      void supabase.removeChannel(channel);
    };
  }, [refresh, id]);

  async function change(action: 'attendance' | 'visibility') {
    if (!state || write.current) return;
    const controller = new AbortController();
    write.current = controller;
    setBusy(true);
    setMessage('');
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      await changePresence(state.mine, action, controller.signal);
    } catch {
      if (write.current === controller)
        setMessage('Sprememba ni potrjena. Preveri trenutno stanje in po potrebi poskusi znova.');
    } finally {
      clearTimeout(timer);
      if (write.current === controller) {
        await refresh();
        write.current = null;
        setBusy(false);
      }
    }
  }
  function badge(user: string | null) {
    return user && state?.active.has(user) ? ' · Active' : '';
  }
  return { state, change, refresh, busy, message, badge };
}

export const PresenceContext = createContext<ReturnType<typeof useClubPresence> | null>(null);
export function usePresence() {
  const value = useContext(PresenceContext);
  if (!value) throw Error('Manjka kontekst prisotnosti');
  return value;
}

import { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { loadProfile, type Profile } from './auth';
import { supabase } from './supabase';

type AuthState = {
  user: Pick<User, 'id' | 'email'> | null | undefined;
  profile: Profile | null;
  error: string | null;
};

export const ProfileContext = createContext<Profile | null>(null);

export function useProfile() {
  const profile = useContext(ProfileContext);
  if (!profile) throw new Error('Manjka prijavljeni uporabnik.');
  return profile;
}

export function useAuthState() {
  const [{ user, profile, error }, setAuth] = useState<AuthState>({
    user: undefined,
    profile: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // INITIAL_SESSION sporoči tudi rezultat obnovitve shranjene seje.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session ? { id: session.user.id, email: session.user.email } : null;
      setAuth((previous) => ({
        user: next,
        profile: next && previous.user?.id === next.id ? previous.profile : null,
        error: null,
      }));
    });
    function syncRefresh(state: string) {
      if (state === 'active') void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    }
    const listener = Platform.OS !== 'web' && AppState.addEventListener('change', syncRefresh);
    if (listener && AppState.currentState) syncRefresh(AppState.currentState);
    return () => {
      data.subscription.unsubscribe();
      if (listener) {
        listener.remove();
        void supabase.auth.stopAutoRefresh();
      }
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    function finish(result: Pick<AuthState, 'profile' | 'error'>) {
      if (controller.signal.aborted) return;
      setAuth((current) => (current.user === user ? { user, ...result } : current));
    }
    loadProfile(user, controller.signal).then(finish, () =>
      finish({
        profile: null,
        error: 'Profila ni mogoče naložiti. Preveri povezavo in poskusi znova.',
      }),
    );
    return () => controller.abort();
  }, [user, attempt]);

  function retry() {
    setAuth((current) => ({ ...current, error: null }));
    setAttempt((value) => value + 1);
  }

  return { profile, error, retry, loading: user !== null && !profile && !error };
}

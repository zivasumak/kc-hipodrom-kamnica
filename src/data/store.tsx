import { createContext, useContext, useState } from 'react';
import { initialHorses, profiles, clubInfo } from './fixtures';
import type { Role } from '../types/demo';

export function useDemoState(role: Role) {
  const [horses, setHorses] = useState(initialHorses);
  const [club, setClub] = useState(clubInfo);
  return {
    role,
    names: profiles,
    horses,
    setHorses,
    club,
    setClub,
  };
}
// Ta kontekst vsebuje le lokalne vzorce, nikoli seje ali pravic Supabase.
export const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null);
export function useDemo() {
  const state = useContext(DemoContext);
  if (!state) throw Error('Manjka demo okolje');
  return state;
}

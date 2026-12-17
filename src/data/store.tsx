import { createContext, useContext, useState } from 'react';
import { facilities } from './demo';
import { initialHorses, profiles, clubInfo, initialSessions } from './fixtures';
import type { Role } from '../types/demo';
import type { Facility } from '../types/club';

export function useDemoState(role: Role) {
  const [horses, setHorses] = useState(initialHorses);
  const [places, setPlaces] = useState<Facility[]>(facilities);
  const [sessions, setSessions] = useState(initialSessions);
  const [club, setClub] = useState(clubInfo);
  const [visible, setVisible] = useState<Record<Role, boolean>>({
    clan: true,
    trener: true,
    konjar: false,
    vodja: false,
  });
  const [attendance, setAttendance] = useState<
    { role: Role; arrival: string; departure?: string }[]
  >([]);
  return {
    role,
    names: profiles,
    horses,
    setHorses,
    places,
    setPlaces,
    sessions,
    setSessions,
    club,
    setClub,
    visible,
    setVisible,
    attendance,
    setAttendance,
  };
}
// Ta kontekst vsebuje le lokalne vzorce, nikoli seje ali pravic Supabase.
export const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null);
export function useDemo() {
  const state = useContext(DemoContext);
  if (!state) throw Error('Manjka demo okolje');
  return state;
}

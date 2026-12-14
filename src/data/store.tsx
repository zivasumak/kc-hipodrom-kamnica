import { createContext, useContext, useState } from 'react';
import { facilities } from './demo';
import { initialTasks, initialHorses, profiles, clubInfo, initialSessions } from './fixtures';
import type { Role, Plan } from '../types/demo';
import type { Facility } from '../types/club';

export function useDemoState(initial: Role) {
  const [role, setRole] = useState<Role>(initial);
  const [names, setNames] = useState(profiles);
  const [horses, setHorses] = useState(initialHorses);
  const [tasks, setTasks] = useState(initialTasks);
  const [places, setPlaces] = useState<Facility[]>(facilities);
  const [sessions, setSessions] = useState(initialSessions);
  const [plans, setPlans] = useState<Plan[]>([]);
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
  const [skipped, setSkipped] = useState<Role[]>([]);
  return {
    role,
    setRole,
    names,
    setNames,
    horses,
    setHorses,
    tasks,
    setTasks,
    places,
    setPlaces,
    sessions,
    setSessions,
    plans,
    setPlans,
    club,
    setClub,
    visible,
    setVisible,
    attendance,
    setAttendance,
    skipped,
    setSkipped,
  };
}
// Ta kontekst vsebuje le lokalne vzorce, nikoli seje ali pravic Supabase.
export const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null);
export function useDemo() {
  const state = useContext(DemoContext);
  if (!state) throw Error('Manjka demo okolje');
  return state;
}

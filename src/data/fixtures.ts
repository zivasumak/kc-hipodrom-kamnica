import type { Horse, Session } from '../types/demo';
import { sessions } from './demo';

export const roles = {
  clan: 'Član',
  trener: 'Trener/inštruktor',
  konjar: 'Konjar',
  vodja: 'Vodja/lastnik',
};
export const profiles = {
  clan: 'Nina Kovač',
  trener: 'Tina Mlakar',
  konjar: 'Luka Koren',
  vodja: 'Maja Novak',
};
export const employees = ['Luka Koren', 'Eva Mlakar', 'Marko Štern'];
export const clubInfo = {
  address: 'Vrbanska cesta 97, 2351 Kamnica',
  phone: '+386 2 620 11 40',
  email: 'info@kckamnica.si',
};
export const weather = '18°';
export const visiblePeople = ['Andrej Lah', 'Jana Kralj'];
export const notices = [
  {
    from: 'Obvestilo kluba · včeraj',
    title: 'Spomladanska delovna akcija',
    body: 'V soboto ob 9. uri se dobimo pred glavnim hlevom.',
  },
  {
    from: 'Sistem · 12. maj',
    title: 'Posodobljena pravila maneže',
    body: 'Preberite nova navodila za uporabo velike maneže.',
  },
];
export const initialHorses: Horse[] = [
  'Aurora',
  'Biser',
  'Luna',
  'Platon',
  'Karin',
  '',
  'Sultan',
  'Mila',
  '',
  'Riko',
]
  .map(
    (name, i): Horse => ({
      id: String(i + 1),
      name,
      box: i + 1,
      owner: i < 2 ? 'clan' : i === 2 ? 'trener' : 'vodja',
      breed: i === 1 ? 'Lipicanec · 2011' : 'Slovenska toplokrvna · 2014',
      feed: '2× dnevno · 2 merici sena, 1 merica muslija',
      field: 'Levi pašnik',
      walker: 'Po navodilih trenerja',
      friends: i === 0 ? 'Luna, Mila' : '',
      care: i === 0 ? 'Občutljiva leva zadnja noga. Pred treningom preveri tetivo.' : '',
    }),
  )
  .filter((h) => h.name);
export const initialSessions: Session[] = [
  ...sessions,
  {
    id: 'small',
    day: 14,
    start: 15,
    end: 16,
    name: 'Individualni trening',
    size: 1,
    exclusive: false,
  },
  { id: 'small', day: 14, start: 19, end: 20, name: 'Dresurni trening', size: 3, exclusive: false },
].map((s, i) => ({ ...s, key: String(i) }));

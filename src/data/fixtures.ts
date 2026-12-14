import type { Horse, Role, Task, Session } from '../types/demo';
import { sessions } from './demo';

export const roles = {
  clan: 'Član',
  trener: 'Trener/inštruktor',
  konjar: 'Konjar',
  vodja: 'Vodja/lastnik',
};
export const descriptions = {
  clan: 'Obiski, opravila in moji konji',
  trener: 'Jahalna šola in treningi',
  konjar: 'Dnevna oskrba konj',
  vodja: 'Vodenje kluba in ekipe',
};
export const roleKeys = Object.keys(roles) as Role[];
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
function task(
  id: string,
  horse: string,
  time: string,
  title: string,
  status: Task['status'],
  instructions: string,
  stamp?: string,
  worker = 0,
): Task {
  return { id, horse, time, title, status, instructions, stamp, worker, day: 14 };
}
export const initialTasks: Task[] = [
  task(
    '1',
    '1',
    '08:00',
    'Jutranje hranjenje',
    'Opravljeno',
    '2 merici sena · preveri vodo',
    '08:12',
  ),
  task('2', '2', '09:00', 'Čiščenje boksa', 'Opravljeno', 'Zamenjaj nastilj', '09:18'),
  task('3', '4', '10:00', 'Izpust', 'Opravljeno', 'Desni pašnik', '10:12'),
  task('4', '5', '11:00', 'Krtačenje', 'Opravljeno', 'Priprava na trening', '11:05'),
  {
    ...task(
      '5',
      '1',
      '16:30',
      'Izpust na pašnik',
      'Načrtovano',
      'Auroro odpelji v levi izpust. Pred izpustom preveri zaščitne gamaše.',
    ),
    note: 'Aurora naj bo danes v levem izpustu.',
    noteAt: '14. maj · 09:14',
  },
  task('6', '2', '17:15', 'Sprehajalec', 'Preklicano', 'Po navodilih lastnice', '11:03'),
  task('7', '1', '19:00', 'Večerno hranjenje', 'Načrtovano', '2 merici sena · preveri vodo'),
  task('8', '3', '19:00', 'Večerno hranjenje', 'Načrtovano', 'Preveri vodo'),
  task('9', '7', '08:00', 'Hranjenje', 'Opravljeno', 'Po navodilih', '08:10', 1),
  {
    ...task(
      '10',
      '1',
      '15:00',
      'Dodatno krtačenje',
      'Čaka na potrditev',
      'Prosim za temeljito krtačenje pred popoldanskim treningom.',
    ),
    day: 15,
    request: true,
  },
];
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

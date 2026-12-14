import type { Facility } from '../types/club';

export const member = 'Nina';
export const days = ['PON', 'TOR', 'SRE', 'ČET', 'PET'].map((label, index) => ({
  label,
  date: 12 + index,
}));

export const facilities: Facility[] = [
  { id: 'large', name: 'Velika maneža', kind: 'Maneža', capacity: 8 },
  { id: 'small', name: 'Mala maneža', kind: 'Maneža', capacity: 5 },
  { id: 'walker', name: 'Sprehajalec', kind: 'Sprehajalka', capacity: 4 },
  { id: 'a', name: 'Izpust A', kind: 'Izpust', capacity: 6 },
  { id: 'b', name: 'Izpust B', kind: 'Izpust', capacity: 4 },
];

// Primeri napovedi za sredo od 14.00 do 19.00, po pol ure.
export const counts: Record<Facility['id'], number[]> = {
  large: [1, 2, 3, 5, 7, 8, 0, 0, 0, 2],
  small: [2, 3, 2, 1, 0, 0, 1, 3, 2, 0],
  walker: [0, 1, 2, 1, 0, 0, 0, 2, 1, 0],
  a: [2, 1, 0, 1, 0, 0, 2, 3, 1, 0],
  b: [0, 1, 2, 3, 4, 5, 4, 3, 2, 1],
};

export const sessions = [
  { id: 'large', day: 14, start: 17, end: 18.5, name: 'Jahalna šola', exclusive: true, size: 8 },
  { id: 'walker', day: 14, start: 16, end: 17.5, name: 'Trening', exclusive: true, size: 4 },
  { id: 'small', day: 15, start: 16, end: 18, name: 'Trening', exclusive: false, size: 3 },
];

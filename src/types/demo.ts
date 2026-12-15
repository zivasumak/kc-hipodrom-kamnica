export type Role = 'clan' | 'trener' | 'konjar' | 'vodja';
export type Horse = {
  id: string;
  owner: Role;
  name: string;
  breed: string;
  box: number;
  feed: string;
  field: string;
  walker: string;
  care: string;
  friends: string;
};
export type Usage = { key: string; id: string; day: number; start: number; end: number };
export type Session = Usage & { name: string; size: number; exclusive: boolean };
export type Plan = Usage & { role: Role; arrival: number; departure: number; horse: string };

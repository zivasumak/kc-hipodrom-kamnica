export type Facility = {
  id: string;
  name: string;
  kind: string;
  capacity: number;
};

export type Interval = {
  time: string;
  count: number;
  session?: { name: string; exclusive: boolean };
};

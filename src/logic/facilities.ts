import type { Tables } from '../types/database.types';
import type { Role } from '../types/demo';

export type Facility = Pick<
  Tables<'objekti'>,
  'id' | 'ime' | 'vrsta' | 'casovni' | 'kapaciteta' | 'oznaka'
>;
const labels: Record<string, string> = {
  maneza: 'Maneže',
  lonza: 'Lonžirni krog',
  sprehajalka: 'Sprehajalka',
  izpust: 'Izpusti',
  boks: 'Boksi',
};

export function canEditFacility(role: Role, item: Facility) {
  return role === 'vodja' && item.vrsta !== 'boks';
}
export function groupFacilities(items: Facility[]) {
  const groups = new Map<string, Facility[]>();
  for (const item of items) {
    const group = groups.get(item.vrsta) ?? [];
    group.push(item);
    groups.set(item.vrsta, group);
  }
  const order = Object.keys(labels);
  return [...groups]
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([kind, rows]) => ({
      kind,
      label: labels[kind] ?? kind,
      rows: rows.sort((a, b) => a.ime.localeCompare(b.ime, 'sl', { numeric: true })),
    }));
}

export function facilityChanges(role: Role, item: Facility, name: string, capacity: string) {
  if (!canEditFacility(role, item)) throw Error('Za urejanje tega objekta nimaš pravic.');
  const ime = name.trim();
  if (!ime) throw Error('Vpiši ime objekta.');
  if (!item.casovni) return { ime };
  const kapaciteta = Number(capacity.trim());
  if (!/^\d+$/.test(capacity.trim()) || kapaciteta < 1 || kapaciteta > 2147483647)
    throw Error('Kapaciteta mora biti pozitivno celo število.');
  return { ime, kapaciteta };
}

export function capacityWarning(peak: number, capacity: number) {
  return peak > capacity
    ? 'Največja napovedana zasedenost od zdaj do sedem dni vnaprej je ' +
        peak +
        '/' +
        capacity +
        '. Napovedi in termini bodo ostali shranjeni.'
    : '';
}

export function facilityChanged(original: Facility, latest: Facility) {
  return original.ime !== latest.ime || original.kapaciteta !== latest.kapaciteta;
}

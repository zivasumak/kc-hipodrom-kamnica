import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canEditFacility,
  facilityChanged,
  facilityChanges,
  capacityWarning,
  groupFacilities,
  type Facility,
} from '../src/logic/facilities.ts';
import { occupancy } from '../src/logic/occupancy.ts';

const arena: Facility = {
  id: 1,
  ime: 'Velika maneža',
  vrsta: 'maneza',
  casovni: true,
  kapaciteta: 8,
  oznaka: 'velika',
};
test('Vodja spremeni le ime in kapaciteto časovnega objekta', () => {
  assert.deepEqual(facilityChanges('vodja', arena, '  Glavna maneža ', '5'), {
    ime: 'Glavna maneža',
    kapaciteta: 5,
  });
  assert.deepEqual(facilityChanges('vodja', { ...arena, casovni: false }, 'Glavna', '5'), {
    ime: 'Glavna',
  });
  assert.equal(arena.kapaciteta, 8);
});
test('Neveljavno ime in kapaciteta se zavrneta pred zapisom', () => {
  assert.throws(() => facilityChanges('vodja', arena, ' \t ', '1'));
  for (const value of ['', '0', '-3', '1.2', '2e1', '2147483648'])
    assert.throws(() => facilityChanges('vodja', arena, 'Nova', value));
});
test('Druge vloge in urejanje boksov so izključeni', () => {
  for (const role of ['clan', 'trener', 'konjar'] as const)
    assert.throws(() => facilityChanges(role, arena, 'Nova', '4'));
  assert.equal(canEditFacility('vodja', { ...arena, vrsta: 'boks', casovni: false }), false);
});
test('Razvrstitev po vrsti in številki ohrani ID objekta', () => {
  const pen = { ...arena, vrsta: 'izpust' };
  const groups = groupFacilities([
    { ...pen, id: 10, ime: 'Izpust 10' },
    arena,
    { ...pen, id: 2, ime: 'Izpust 2' },
  ]);
  assert.deepEqual(
    groups.map((g) => g.rows.map((r) => r.id)),
    [[1], [2, 10]],
  );
});
test('Po osvežitvi se spremeni ocena kapacitete, rezervacija ostane prednostna', () => {
  const slot = { count: 5, events: [], reserved: [] };
  assert.equal(occupancy(slot, 8), 'low');
  assert.equal(occupancy(slot, 5), 'full');
  assert.equal(capacityWarning(5, 5), '');
  assert.equal(occupancy(slot, 4), 'over');
  assert.match(capacityWarning(5, 4), /5\/4/);
  assert.equal(occupancy({ ...slot, reserved: ['trening'] }, 4), 'exclusive');
});

test('Osvežitev zazna sočasno spremembo imena ali kapacitete odprtega objekta', () => {
  assert.equal(facilityChanged(arena, { ...arena }), false);
  assert.equal(facilityChanged(arena, { ...arena, ime: 'Glavna' }), true);
  assert.equal(facilityChanged(arena, { ...arena, kapaciteta: 2 }), true);
});

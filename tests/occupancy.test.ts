import assert from 'node:assert/strict';
import { test } from 'node:test';
import { occupancy } from '../src/logic/occupancy.ts';

test('Objekt brez obiskovalcev je prost', () => {
  assert.equal(occupancy({ time: '10:00', count: 0 }, 5), 'free');
});

test('Objekt je zaseden tudi pri natanko doseženi kapaciteti', () => {
  assert.equal(occupancy({ time: '10:00', count: 2 }, 5), 'busy');
  assert.equal(occupancy({ time: '10:00', count: 5 }, 5), 'busy');
});

test('Že en obiskovalec nad kapaciteto pomeni prekoračitev', () => {
  assert.equal(occupancy({ time: '10:00', count: 6 }, 5), 'over');
});

test('Izključna uporaba ima pri prikazu prednost pred prekoračitvijo kapacitete', () => {
  const slot = {
    time: '10:00',
    count: 6,
    session: { name: 'Jahalna šola', exclusive: true },
  };
  assert.equal(occupancy(slot, 5), 'exclusive');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forecastLabel, validate } from '../src/logic/visits.ts';
const use = { place: 1, a: '05:00', b: '05:01', horses: [1, 2] };
const v = { arrival: '05:00', departure: '24:00', uses: [use] };
test('Meje obiska in uporabe', () => {
  assert.equal(validate(v), undefined);
  assert.equal(validate({ ...v, uses: [] }), undefined);
  for (const arrival of ['04:59', '05:01', '24:00', '05:60', ''])
    assert.ok(validate({ ...v, arrival }));
  for (const b of ['24:01', '05:00', '04:59']) assert.ok(validate({ ...v, uses: [{ ...use, b }] }));
  for (const horses of [[], [1, 1]]) assert.ok(validate({ ...v, uses: [{ ...use, horses }] }));
});
test('Konj lahko zamenja objekt takoj po koncu uporabe', () => {
  const next = { ...use, place: 2, b: '05:02' };
  assert.ok(validate({ ...v, uses: [use, next] }));
  assert.equal(validate({ ...v, uses: [use, { ...next, a: '05:01' }] }), undefined);
  assert.equal(validate({ ...v, uses: [use, { ...next, horses: [3] }] }), undefined);
});
test('Kratek interval pokaže opozorila A01', () => {
  const p = { capacity: 1, day: [{ count: 2, reserved: ['trening'], events: [] }] };
  assert.match(forecastLabel(p, use), /Ekskluzivni termin.*Prezasedeno.*2\/1/);
  p.capacity = 2;
  assert.match(forecastLabel(p, use), /Polno/);
});

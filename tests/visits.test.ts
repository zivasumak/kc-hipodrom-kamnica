import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forecastLabel, validate, reservationWarnings } from '../src/logic/visits.ts';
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
  assert.match(forecastLabel(p, use), /Prezasedeno.*2\/1/);
  p.capacity = 2;
  assert.match(forecastLabel(p, use), /Polno/);
});

const reservation = {
  ime: 'Velika maneža',
  objekt_id: 1,
  vrsta: 'jahalna_sola',
  zacetek: '10:02:00',
  konec: '11:03:00',
};
test('Opozorilo je vidno tudi brez konja in pri delnem prekrivanju', () => {
  for (const [a, b] of [
    ['10:00', '10:03'],
    ['11:02', '11:04'],
    ['10:02', '11:03'],
    ['10:15', '10:16'],
    ['09:00', '12:00'],
  ]) {
    const warnings = reservationWarnings([{ place: 1, a, b, horses: [] }], [reservation]);
    assert.match(warnings[0], /Velika maneža.*10\.02.*11\.03.*jahalno šolo/);
  }
});
test('Stik v isti četrtini ure, drug objekt in neveljaven interval ne sprožijo opozorila', () => {
  const u = { ...use, a: '10:00', b: '10:02' };
  assert.deepEqual(
    reservationWarnings(
      [
        u,
        { ...u, a: '11:03', b: '11:04' },
        { ...u, place: 2, b: '10:35' },
        { ...u, a: '10:15', b: '10:15' },
      ],
      [reservation],
    ),
    [],
  );
});
test('Sveže preverjanje pred shranjevanjem odkrije nov trening, napoved ostane veljavna', () => {
  const u = { ...use, a: '10:00', b: '11:00' };
  assert.deepEqual(reservationWarnings([u], []), []);
  assert.match(reservationWarnings([u], [{ ...reservation, vrsta: 'trening' }])[0], /za trening/);
  assert.equal(validate({ ...v, uses: [u] }), undefined);
});

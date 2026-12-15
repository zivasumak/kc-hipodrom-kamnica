import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  clubTime,
  daysFrom,
  intervalsFrom,
  intervalSelection,
  slots,
  occupancy,
  parsePlace,
  summary,
} from '../src/logic/occupancy.ts';
import { contains, focus, layerTransform, move, initial } from '../src/logic/map.ts';

test('Pragovi so relativni glede na kapaciteto, rezervacija ima prednost', () => {
  const state = (count: number | null, capacity: number, reserved: string[] = []) =>
    occupancy({ count, events: [], reserved }, capacity);
  assert.deepEqual(
    [0, 5, 6, 8, 9, null].map((n) => state(n, 8)),
    ['free', 'low', 'high', 'full', 'over', 'unknown'],
  );
  assert.equal(state(1, 1), 'full');
  assert.equal(state(4, 5), 'high');
  assert.equal(state(5, 3, ['trening']), 'exclusive');
});
test('Lokalni čas, poletni in zimski prehod, konec leta', () => {
  const at = (s: string) => clubTime(new Date(s));
  assert.equal(slots.length, 76);
  assert.equal(slots[75], '23:45–24:00');
  assert.equal(at('2026-03-29T02:59:59Z').index, -1);
  assert.equal(at('2026-03-29T03:00:00Z').index, 0);
  assert.equal(at('2026-10-25T04:15:00Z').index, 1);
  assert.equal(at('2026-12-31T22:59:59Z').index, 75);
  assert.deepEqual(at('2027-01-01T08:00:00+09:00'), { day: '2027-01-01', index: -20 });
  assert.equal(daysFrom('2026-12-30')[7], '2027-01-06');
});
test('Povečava ohrani sidro in pomanjšava ponastavi pogled', () => {
  const p = { x: 915, y: 115 };
  const c = move(initial, p, p, 4);
  assert.equal(c.x + p.x / 4, p.x);
  assert.equal(c.y + p.y / 4, p.y + 450);
  assert.deepEqual(move(c, p, p, 0.01), initial);
});
test('Tloris sprejme decimalni niz, prazne koordinate pa zavrne', () => {
  const row = {
    id: 1,
    ime: 'Boks 1',
    vrsta: 'boks',
    kapaciteta: 1,
    pozicija_x: '967.5',
    pozicija_y: '971',
    geometrija: { points: '960,962 979,972 961,982', number: 1 },
    intervali: [],
  };
  assert.equal(parsePlace(row).x, 967.5);
  assert.equal(parsePlace(row).y, 971);
  assert.throws(() => parsePlace({ ...row, pozicija_x: '' }));
});

test('Podatki SQL imajo enolične številke in sidra znotraj tlorisa', () => {
  const seed = readFileSync('supabase/a01_objekti.sql', 'utf8');
  const boxes: number[] = [],
    pens: number[] = [];
  const rows = seed.matchAll(
    /'([^']+)','([^']+)','([^']+)',(\d+),(\d+),(\d+),'(\{.*?\})',(true|false)/g,
  );
  for (const [, key, ime, vrsta, k, x, y, g, t] of rows) {
    const p = parsePlace({
      id: 1,
      ime,
      vrsta,
      kapaciteta: +k,
      pozicija_x: +x,
      pozicija_y: +y,
      geometrija: JSON.parse(g),
      intervali: t === 'true' ? Array(76).fill([9, ['trening'], ['trening']]) : [],
    });
    assert.ok(contains(p, p.x, p.y), key);
    if (p.box) boxes.push(p.box);
    if (vrsta === 'izpust') pens.push(p.capacity);
    if (key === 'velika') {
      const result = summary(p, 0);
      assert.equal(result.over, true);
      assert.match(result.details, /Rezervirano za trening/);
    }
  }
  assert.deepEqual(
    boxes,
    Array.from({ length: 35 }, (_, i) => i + 1),
  );
  assert.deepEqual(pens, [...Array(12).fill(1), 3, 3]);
});

test('Ob 14.37 je prvi današnji interval 14.30, jutri je vseh 76', () => {
  const now = clubTime(new Date('2026-12-15T13:37:00Z'));
  const today = intervalSelection(now, now.day, 0);
  assert.deepEqual(today, { first: 38, index: 38 });
  assert.deepEqual(intervalsFrom(today.first)[0], { index: 38, label: '14:30–14:45' });
  assert.equal(intervalsFrom(today.first).length, 38);
  const tomorrow = intervalSelection(now, '2026-12-16', 0);
  assert.deepEqual(tomorrow, { first: 0, index: 0 });
  assert.equal(intervalsFrom(tomorrow.first).length, 76);
  assert.equal(intervalsFrom(tomorrow.first)[0].label, '05:00–05:15');
});
test('Ročna izbira ostane do izteka, pregled se začne z izbranim intervalom', () => {
  const day = '2026-12-15';
  for (const [current, expected] of [
    [-1, 0],
    [0, 0],
    [38, 38],
    [75, 75],
  ]) {
    const selection = intervalSelection({ day, index: current }, day, 0);
    assert.equal(selection.index, expected);
    assert.equal(selection.first, expected);
  }
  const selected = intervalSelection({ day, index: 38 }, day, 42);
  assert.equal(selected.index, 42);
  assert.equal(intervalsFrom(selected.index)[0].label, '15:30–15:45');
  assert.equal(intervalSelection({ day, index: 43 }, day, 42).index, 43);
  assert.deepEqual(intervalsFrom(75), [{ index: 75, label: '23:45–24:00' }]);
});
test('Sidro, premik in položaj ostrega izreza ustrezajo istemu merilu', () => {
  const a = focus(
    [
      { x: 90, y: 100 },
      { x: 210, y: 100 },
    ],
    300,
  );
  const b = focus(
    [
      { x: 40, y: 110 },
      { x: 280, y: 110 },
    ],
    300,
  );
  const zoomed = move(initial, a, b, b.distance / a.distance);
  assert.equal(zoomed.zoom, 2);
  assert.equal(zoomed.x + b.x / 2, a.x);
  assert.equal(zoomed.y + b.y / 2, 450 + a.y);
  const pan = move(zoomed, { x: 610, y: 400 }, { x: 570, y: 360 }, 1);
  assert.deepEqual(layerTransform(zoomed, pan, 300), [
    { translateX: -10 },
    { translateY: -10 },
    { scale: 1 },
  ]);
  assert.deepEqual(layerTransform(pan, pan, 300), [
    { translateX: 0 },
    { translateY: 0 },
    { scale: 1 },
  ]);
});

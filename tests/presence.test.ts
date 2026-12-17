import assert from 'node:assert/strict';
import { test } from 'node:test';
import { presenceView, attendanceLabel, canHidePresence } from '../src/logic/presence.ts';

const me = { id: 'a', ime: 'Ana', aktiven: false, vidno: false, verzija: '', skupaj: 1 };
const other = { ...me, id: 'b', aktiven: true, vidno: true };

test('Prihod in odhod sta vidna uporabniku tudi pri skriti prisotnosti', () => {
  for (const aktiven of [false, true, false, true, false]) {
    const view = presenceView(me.id, [{ ...me, aktiven }]);
    assert.equal(view.active.has(me.id), aktiven);
    assert.deepEqual(view.visible, []);
  }
});

test('Enaki imeni nimata skupne oznake Active', () => {
  const view = presenceView(me.id, [me, other]);
  assert.deepEqual(view.visible, [other]);
  assert.deepEqual([...view.active], [other.id]);
});

test('Odhod, skritje ali izginotje uporabnika odstrani oznako', () => {
  for (const rows of [[{ ...other, vidno: false }], [{ ...other, aktiven: false }], []]) {
    const view = presenceView(me.id, [me, ...rows]);
    assert.equal(view.active.size, 0);
    assert.deepEqual(view.visible, []);
  }
});

test('Manjkajoč profil ne prevzame stanja drugega računa', () => {
  assert.throws(() => presenceView(me.id, [other]));
});

test('Skupno število vključuje skrite uporabnike in javni seznam vključuje prijavljenega', () => {
  const self = { ...me, aktiven: true, vidno: true, skupaj: 5 };
  const rows = [
    { ...other, skupaj: 5 },
    { ...other, id: 'c', skupaj: 5 },
  ];
  const view = presenceView(me.id, [self, ...rows]);
  assert.equal(view.total, 5);
  assert.deepEqual(view.visible, [self, ...rows]);
  const hidden = presenceView(me.id, [{ ...self, vidno: false }, ...rows]);
  assert.equal(hidden.total, 5);
  assert.deepEqual(hidden.visible, rows);
  assert.ok(hidden.active.has(me.id));
});

test('Zasebnost izbirata samo član in trener', () => {
  assert.deepEqual(['clan', 'trener', 'konjar', 'vodja'].map(canHidePresence), [
    true,
    true,
    false,
    false,
  ]);
});

test('Števec uporablja slovenske oblike', () => {
  assert.equal(attendanceLabel(1), '1 uporabnik na klubu');
  assert.equal(attendanceLabel(2), '2 uporabnika na klubu');
  assert.equal(attendanceLabel(3), '3 uporabniki na klubu');
  assert.equal(attendanceLabel(5), '5 uporabnikov na klubu');
});

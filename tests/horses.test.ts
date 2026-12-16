import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assignmentText,
  availableBoxes,
  canAssignBox,
  canEditHorse,
  groupBoxes,
  horseBox,
  horseFields,
} from '../src/logic/horses.ts';

test('Član in trener urejata samo konje s svojim ID-jem lastnika', () => {
  for (const role of ['clan', 'trener'] as const) {
    const profile = { id: 'jaz', role };
    assert.equal(canEditHorse(profile, { lastnik_id: 'jaz' }), true);
    assert.equal(canEditHorse(profile, { lastnik_id: 'drugi' }), false);
    assert.equal(canEditHorse(profile, { lastnik_id: null }), false);
  }
});

test('Vodja ureja le klubske konje, konjar nobenega', () => {
  for (const lastnik_id of [null, 'jaz', 'drugi']) {
    assert.equal(canEditHorse({ id: 'jaz', role: 'vodja' }, { lastnik_id }), lastnik_id === null);
    assert.equal(canEditHorse({ id: 'jaz', role: 'konjar' }, { lastnik_id }), false);
  }
});

test('Ime ne sme biti prazno ali sestavljeno samo iz belih znakov', () => {
  for (const ime of ['', ' \t\n']) {
    assert.equal(horseFields({ ime }), 'Vnesi ime konja.');
  }
});

test('Obrazec shrani le urejena polja konja, prazna polja postanejo NULL', () => {
  const values = {
    ime: '  Biser  ',
    boks_id: '77',
    pasma: ' Lipicanec ',
    letnica_rojstva: '2011',
    prehrana: '   ',
    posebna_nega: 'Krtačenje',
    opombe: '  Opomba ',
    kompatibilnost: 'Luna, Sultan',
    id: '1',
    lastnik_id: 'drugi',
    fotografija: 'https://example.com',
  };
  assert.deepEqual(horseFields(values), {
    ime: 'Biser',
    prehrana: null,
    pasma: 'Lipicanec',
    letnica_rojstva: 2011,
    navodila_sprehajalka: null,
    navodila_izpust: null,
    posebna_nega: 'Krtačenje',
    opombe: 'Opomba',
    kompatibilnost: 'Luna, Sultan',
  });
});

test('Konj nastane brez dodelitve, prazna pasma in letnica postaneta NULL', () => {
  const result = horseFields({ ime: 'Biser', letnica_rojstva: ' ' });
  assert.ok(typeof result !== 'string');
  assert.equal('boks_id' in result, false);
  assert.equal(result.pasma, null);
  assert.equal(result.letnica_rojstva, null);
});

test('Letnica rojstva ima štiri števke in je lahko največ trenutno leto', () => {
  const year = new Date().getFullYear();
  const fields = { ime: 'Luna' };
  const result = horseFields({ ...fields, letnica_rojstva: String(year) });
  assert.ok(typeof result !== 'string');
  assert.equal(result.letnica_rojstva, year);
  for (const letnica_rojstva of [
    '-2010',
    '999',
    '0001',
    '2010.5',
    '2e03',
    '10000',
    String(year + 1),
  ]) {
    assert.equal(typeof horseFields({ ...fields, letnica_rojstva }), 'string');
  }
});

test('Le vodja lahko upravlja dodelitev, tudi pri zasebnem konju', () => {
  assert.equal(canAssignBox('vodja'), true);
  for (const role of ['clan', 'trener', 'konjar'] as const) {
    assert.equal(canAssignBox(role), false);
  }
});

const boxes = [
  { id: 97, oznaka: 'b3', ime: 'Boks 3' },
  { id: 5, oznaka: null, ime: 'Boks 25' },
  { id: 41, oznaka: 'b11', ime: 'Boks 11' },
];

test('Profil prikaže ime in oznako objekta ali pojasni manjkajočo dodelitev', () => {
  assert.equal(horseBox({ assigned: null }), 'Boks ni dodeljen');
  assert.equal(horseBox({ assigned: boxes[0] }), 'Boks 3 · b3');
  assert.equal(horseBox({ assigned: boxes[1] }), 'Boks 25');
});

test('Pri enakih imenih ID določa, kateri boks sme konj obdržati', () => {
  const horses = [
    { id: 8, ime: 'Luna', boks_id: 97 },
    { id: 9, ime: 'Luna', boks_id: 5 },
    { id: 2, ime: 'Svit', boks_id: null },
  ];
  assert.deepEqual(availableBoxes(boxes, horses, 8), [boxes[0], boxes[2]]);
  assert.deepEqual(availableBoxes(boxes, horses, 9), [boxes[1], boxes[2]]);
  assert.deepEqual(availableBoxes(boxes, horses, 2), [boxes[2]]);
  assert.deepEqual(availableBoxes([], horses, 2), []);
});

test('Hlevi A–E upoštevajo meje oznak boksov ne glede na ID objekta', () => {
  const all = Array.from({ length: 35 }, (_, i) => ({
    id: 100 - i,
    oznaka: 'b' + (i + 1),
    ime: 'Boks ' + (i + 1),
  }));
  const groups = groupBoxes(all);
  assert.deepEqual(
    groups.map((g) => [g.name, g.boxes.length]),
    [
      ['Hlev A', 4],
      ['Hlev B', 6],
      ['Hlev C', 6],
      ['Hlev D', 11],
      ['Hlev E', 8],
    ],
  );
  assert.deepEqual(
    groups.flatMap((g) => g.boxes),
    all,
  );
});

test('Neznane in manjkajoče oznake ostanejo med drugimi boksi brez izmišljenih objektov', () => {
  const other = [
    boxes[1],
    { id: 3, oznaka: 'b36', ime: 'Boks 1' },
    { id: 4, oznaka: 'x1', ime: 'X' },
  ];
  const groups = groupBoxes([boxes[0], ...other]);
  assert.deepEqual(groups.at(-1), { name: 'Drugi boksi', boxes: other });
  assert.deepEqual(
    groups.flatMap((g) => g.boxes),
    [boxes[0], ...other],
  );
});

test('Tloris loči vidnega konja, skrito dodelitev in nedodeljen boks', () => {
  assert.equal(assignmentText({ id: 8, ime: 'Luna' }), 'Dodeljen · Luna #8');
  assert.equal(assignmentText('other'), 'Dodeljen drugemu konju');
  assert.equal(assignmentText(null), 'Nedodeljen');
});

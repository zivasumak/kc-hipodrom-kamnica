import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxTaken, canEditHorse, horseFields } from '../src/logic/horses.ts';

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
    assert.equal(horseFields({ ime, boks: '' }, []), 'Vnesi ime konja.');
  }
});

test('Obrazec shrani le urejena polja konja, prazna polja postanejo NULL', () => {
  const values = {
    ime: '  Biser  ',
    boks: '10',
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
  assert.deepEqual(horseFields(values, []), {
    ime: 'Biser',
    boks: 10,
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

test('Brez boksa, pasme in letnice se shranijo vrednosti NULL', () => {
  const result = horseFields({ ime: 'Biser', boks: '', letnica_rojstva: ' ' }, [
    { id: 1, boks: null },
  ]);
  assert.ok(typeof result !== 'string');
  assert.equal(result.boks, null);
  assert.equal(result.pasma, null);
  assert.equal(result.letnica_rojstva, null);
});

test('Letnica rojstva ima štiri števke in je lahko največ trenutno leto', () => {
  const year = new Date().getFullYear();
  const fields = { ime: 'Luna', boks: '1' };
  const result = horseFields({ ...fields, letnica_rojstva: String(year) }, []);
  assert.ok(typeof result !== 'string');
  assert.equal(result.letnica_rojstva, year);
  assert.equal(result.boks, 1);
  for (const letnica_rojstva of [
    '-2010',
    '999',
    '0001',
    '2010.5',
    '2e03',
    '10000',
    String(year + 1),
  ]) {
    assert.equal(typeof horseFields({ ...fields, letnica_rojstva }, []), 'string');
  }
});

test('Hlev A dovoljuje samo bokse od 1 do 10', () => {
  for (const boks of ['-2', '0', '1.5', '2x', '1e1', '11']) {
    assert.equal(typeof horseFields({ ime: 'Luna', boks }, []), 'string');
  }
});

test('Zaseden boks lahko obdrži le isti konj', () => {
  const horses = [{ id: 7, boks: 3 }];
  const fields = { ime: 'Luna', boks: '3' };
  assert.equal(horseFields(fields, horses), boxTaken);
  assert.equal(horseFields(fields, horses, 8), boxTaken);
  assert.notEqual(typeof horseFields(fields, horses, 7), 'string');
});

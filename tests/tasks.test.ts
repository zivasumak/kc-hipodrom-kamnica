import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canDecide,
  canRequest,
  chronological,
  displayDate,
  localDate,
  parseDate,
  requestStatuses,
  saveOnce,
  shiftDay,
  taskActions,
  taskFields,
  taskProgress,
  taskRange,
  taskTypes,
} from '../src/logic/tasks.ts';

const horses = [
  { id: 5, ime: 'Luna' },
  { id: 7, ime: 'Luna' },
];
const form = {
  konj_id: '7',
  vrsta: 'izpust',
  datum: '29.02.2024',
  predvideni_cas: '08:05',
  navodila: '  Levi izpust  ',
};

test('Pri enakih imenih odloča ID, navodila se obrežejo in datum se pretvori za bazo', () => {
  assert.deepEqual(taskFields(form, horses), {
    konj_id: 7,
    vrsta: 'izpust',
    datum: '2024-02-29',
    predvideni_cas: '08:05',
    navodila: 'Levi izpust',
  });
  for (const vrsta of Object.keys(taskTypes)) {
    assert.equal(typeof taskFields({ ...form, vrsta }, horses), 'object');
  }
});

test('Opravilo zahteva obstoječega konja, dovoljeno vrsto, navodila in veljaven čas', () => {
  for (const invalid of [
    { konj_id: '' },
    { konj_id: '9' },
    { vrsta: '' },
    { vrsta: 'sprehod' },
    { navodila: ' \t\n' },
    { predvideni_cas: '' },
    { predvideni_cas: '8:05' },
    { predvideni_cas: '24:00' },
    { predvideni_cas: '12:60' },
    { datum: '31.04.2026' },
  ]) {
    assert.equal(
      typeof taskFields({ ...form, ...invalid }, horses),
      'string',
      JSON.stringify(invalid),
    );
  }
  assert.equal(typeof taskFields(form, []), 'string');
});

test('Vnos datuma preveri dolžino meseca, prestopno leto in obliko', () => {
  for (const value of ['', '00.03.2026', '31.04.2026', '29.02.2025', '12.13.2026', '1.1.2026']) {
    assert.equal(parseDate(value), null);
  }
  assert.equal(parseDate(displayDate('2024-02-29')), '2024-02-29');
});

test('Danes in jutri sledita lokalnemu dnevu tudi tik ob polnoči in ob menjavi leta', () => {
  const today = localDate(new Date(2026, 11, 31, 0, 5));
  assert.equal(today, '2026-12-31');
  assert.equal(localDate(new Date(2026, 11, 31, 23, 55)), today);
  assert.deepEqual(taskRange('Danes', today), { from: today, to: today });
  assert.deepEqual(taskRange('Jutri', today), { from: '2027-01-01', to: '2027-01-01' });
  assert.equal(shiftDay('2026-03-29', 1), '2026-03-30');
  assert.equal(shiftDay('2026-10-26', -1), '2026-10-25');
});

test('Tedenski filter od ponedeljka do nedelje vključuje oba robova tudi čez novo leto', () => {
  const range = { from: '2026-12-28', to: '2027-01-03' };
  for (const day of [range.from, '2027-01-01', range.to]) {
    assert.deepEqual(taskRange('Ta teden', day), range);
  }
  assert.deepEqual(taskRange('Ta teden', '2027-01-04'), { from: '2027-01-04', to: '2027-01-10' });
});

test('Razvrščanje upošteva datum, uro in pri istem času ID', () => {
  const rows = [
    { id: 2, datum: '2027-01-01', predvideni_cas: '09:00:00' },
    { id: 3, datum: '2026-12-31', predvideni_cas: '18:00:00' },
    { id: 4, datum: '2026-12-31', predvideni_cas: '07:00:00' },
    { id: 1, datum: '2027-01-01', predvideni_cas: '09:00:00' },
  ];
  assert.deepEqual(
    rows.sort(chronological).map((t) => t.id),
    [4, 3, 1, 2],
  );
});

test('Preklic ne vpliva na napredek, prazni seznami imajo nič odstotkov', () => {
  const cancelled = { status: 'preklicano' };
  for (const tasks of [[], [cancelled]]) {
    assert.deepEqual(taskProgress(tasks), { done: 0, pending: 0, total: 0, percent: 0 });
  }
  const done = { status: 'opravljeno' };
  assert.deepEqual(taskProgress([done, cancelled, done, { status: 'nacrtovano' }]), {
    done: 2,
    pending: 1,
    total: 3,
    percent: 67,
  });
});

const none = { note: false, edit: false, cancel: false, complete: false };

test('Član in trener smeta dodati opombo in preklicati le opravilo svojega konja', () => {
  for (const role of ['clan', 'trener'] as const) {
    const profile = { id: 'jaz', role };
    assert.deepEqual(taskActions(profile, 'jaz', 'nacrtovano'), {
      ...none,
      note: true,
      cancel: true,
    });
    for (const owner of ['drugi', null]) {
      assert.deepEqual(taskActions(profile, owner, 'nacrtovano'), none);
    }
  }
});

test('Konjar samo zaključi opravilo, vodja ga lahko tudi uredi ali prekliče', () => {
  for (const owner of ['drugi', null]) {
    assert.deepEqual(taskActions({ id: 'jaz', role: 'konjar' }, owner, 'nacrtovano'), {
      ...none,
      complete: true,
    });
    assert.deepEqual(taskActions({ id: 'jaz', role: 'vodja' }, owner, 'nacrtovano'), {
      note: false,
      edit: true,
      cancel: true,
      complete: true,
    });
  }
});

test('Pri obeh končnih statusih so vsa dejanja onemogočena', () => {
  for (const role of ['clan', 'trener', 'vodja', 'konjar'] as const) {
    for (const status of ['opravljeno', 'preklicano']) {
      assert.deepEqual(taskActions({ id: 'jaz', role }, 'jaz', status), none);
    }
  }
});

test('Zahtevek lahko odda le član ali trener za svojega konja', () => {
  const choices = [
    { id: 5, ime: 'Luna', lastnik_id: 'drugi' },
    { id: 7, ime: 'Luna', lastnik_id: 'jaz' },
    { id: 8, ime: 'Luna', lastnik_id: null },
  ];
  for (const role of ['clan', 'trener', 'konjar', 'vodja'] as const) {
    const own = choices.filter((h) => canRequest({ id: 'jaz', role }, h.lastnik_id));
    assert.deepEqual(own.map((h) => h.id), role === 'clan' || role === 'trener' ? [7] : []);
    assert.equal(typeof taskFields({ ...form, konj_id: '5' }, own), 'string');
  }
});

test('Zahtevek tudi po potrditvi prikazuje svoj status, ločen od statusa opravila', () => {
  assert.equal(requestStatuses.caka_na_potrditev, 'Čaka na potrditev');
  assert.equal(requestStatuses.potrjeno, 'Potrjeno');
  assert.equal(requestStatuses.zavrnjeno, 'Zavrnjeno');
});

test('Samo vodja lahko odloča in le dokler zahtevek čaka na potrditev', () => {
  for (const role of ['clan', 'trener', 'konjar', 'vodja'] as const) {
    assert.equal(canDecide(role, 'caka_na_potrditev'), role === 'vodja');
    assert.equal(canDecide(role, 'potrjeno'), false);
    assert.equal(canDecide(role, 'zavrnjeno'), false);
  }
});

test('Dvojni dotik sproži en zapis in eno osvežitev šele po uspehu', async () => {
  const saving = { current: false };
  const events: string[] = [];
  const busy = (value: boolean) => events.push(value ? 'začetek' : 'konec');
  const reload = () => events.push('osveži');
  const save = async () => {
    events.push('zapis');
  };
  const first = saveOnce(saving, save, reload, busy);
  const second = saveOnce(saving, save, reload, busy);
  assert.deepEqual(events, ['začetek', 'zapis']);
  await Promise.all([first, second]);
  assert.deepEqual(events, ['začetek', 'zapis', 'osveži', 'konec']);
});

test('Napaka ne sproži potrditve uspeha in dovoljuje ponoven poskus', async () => {
  const saving = { current: false };
  let saved = 0;
  const success = () => saved++;
  const states: boolean[] = [];
  const busy = (value: boolean) => states.push(value);
  const fail = async () => {
    throw new Error('Povezava');
  };
  await assert.rejects(saveOnce(saving, fail, success, busy), /Povezava/);
  assert.equal(saved, 0);
  assert.deepEqual(states, [true, false]);
  await saveOnce(saving, () => Promise.resolve(), success, busy);
  assert.equal(saved, 1);
});

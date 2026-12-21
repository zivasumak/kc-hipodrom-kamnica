import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  canManage,
  draftFor,
  newTrainingDay,
  trainingError,
  trainingEnd,
  trainingFields,
  validateTraining,
} from '../src/logic/training.ts';
import { summary, type Place } from '../src/logic/occupancy.ts';

const draft = { ...draftFor('2099-12-18', 'a', 5), seats: '4' };

test('Trener upravlja le svoje termine, vodja vse', () => {
  const trainer = { id: 'a', role: 'trener' } as const;
  assert.ok(canManage(trainer, 'a'));
  assert.ok(!canManage(trainer, 'b'));
  assert.ok(canManage({ ...trainer, role: 'vodja' }, 'b'));
  assert.ok(!canManage({ ...trainer, role: 'clan' }, 'a'));
  assert.ok(!canManage({ ...trainer, role: 'konjar' }, 'a'));
});

test('Organizirani termin zahteva odgovornega trenerja, objekt in veljaven čas', () => {
  assert.equal(validateTraining({ ...draft, start: '05:00', duration: '1140' }), undefined);
  for (const fields of [
    { trainer: '' },
    { place: 0 },
    { start: '04:59' },
    { start: '23:01' },
    { duration: '0' },
    { duration: '-1' },
  ])
    assert.ok(validateTraining({ ...draft, ...fields }));
});

for (const kind of ['trening', 'jahalna_sola'] as const) {
  test(kind + ' potrebuje omejitev prijav brez ocene števila konj', () => {
    for (const exclusive of [false, true]) {
      const term = { ...draft, kind, exclusive, seats: '12' };
      assert.equal(validateTraining(term), undefined);
      assert.ok(validateTraining({ ...term, seats: '' }));
      assert.equal(trainingFields(term).stevilo_udelezencev, 12);
      assert.equal('stevilo_konj' in trainingFields(term), false);
      assert.equal(trainingFields(term).ekskluzivno, exclusive);
    }
  });
}

test('Urejanje ohrani odgovornega trenerja, vrsto in minutni interval', () => {
  const changed = { ...draft, kind: 'jahalna_sola' as const, start: '10:02', duration: '1' };
  const row = { ...trainingFields(changed), id: 1, revizija: 'v1', stevilo_konj: 9 };
  assert.deepEqual(draftFor(row.datum, 'b', 3, row), changed);
  assert.match(trainingError('23P01'), /prekriva/);
});

test('A01 razlikuje razlog rezervacije in opozori na preseženo kapaciteto', () => {
  const place: Place = {
    id: 1,
    name: 'Maneža',
    kind: 'maneza',
    capacity: 8,
    x: 0,
    y: 0,
    points: undefined,
    radius: 1,
    box: null,
    day: [
      { count: 0, reserved: ['trening'], events: ['Trening'] },
      { count: 0, reserved: ['jahalno šolo'], events: ['Jahalna šola'] },
      { count: 10, reserved: [], events: ['Trening'] },
    ],
  };
  assert.equal(summary(place, 0).details, 'Rezervirano za trening');
  assert.equal(summary(place, 1).details, 'Rezervirano za jahalno šolo');
  assert.equal(summary(place, 2).over, true);
});

test('Konec upošteva trajanje, prehod ure in polnoč', () => {
  for (const [duration, end] of [
    ['30', '10:45'],
    ['45', '11:00'],
    ['60', '11:15'],
    ['77', '11:32'],
  ])
    assert.equal(trainingEnd('10:15', duration), end);
  assert.equal(trainingEnd('23:15', '45'), '24:00');
  for (const invalid of ['46', '1.5', '0', '', '-2'])
    assert.equal(trainingEnd('23:15', invalid), '');
});

test('Ljubljanski začetek poleti in pozimi preverimo tudi po čakanju v obrazcu', () => {
  for (const [day, hour] of [
    ['2026-07-12', '08'],
    ['2026-12-12', '09'],
  ]) {
    const value = { ...draft, day, start: '10:00' };
    const start = new Date(day + 'T' + hour + ':00:00Z');
    assert.equal(validateTraining(value, new Date(+start - 1)), undefined);
    assert.equal(validateTraining(value, start), undefined);
    assert.match(validateTraining(value, new Date(+start + 1))!, /minil/);
  }
});
test('Po ljubljanski polnoči včerajšnji datum ni veljaven', () => {
  const now = new Date('2026-12-17T23:01:00Z');
  assert.match(
    validateTraining({ ...draft, day: '2026-12-17', start: '23:59', duration: '1' }, now)!,
    /datum/,
  );
  assert.match(validateTraining({ ...draft, day: '2027-02-29' }, now)!, /datum/);
  assert.equal(validateTraining({ ...draft, day: '2026-12-18', start: '05:00' }, now), undefined);
});
test('Odprtje ob 05.00 in zaprtje točno ob 24.00 sta dovoljeni meji', () => {
  const now = new Date('2026-12-17T03:59:59Z');
  const check = (start: string, duration: string) =>
    validateTraining({ ...draft, day: '2026-12-17', start, duration }, now);
  assert.ok(check('04:59', '1'));
  assert.equal(check('05:00', '1140'), undefined);
  assert.equal(check('23:59', '1'), undefined);
  assert.match(check('23:59', '2')!, /24:00/);
  assert.ok(check('24:00', '1'));
  for (const d of ['0', '-1', '1.5', '']) assert.match(check('05:00', d)!, /Trajanje/);
});
test('Nov termin dobi veljaven privzeti začetek tudi ob koncu dneva', () => {
  const day = '2026-12-17';
  assert.deepEqual(newTrainingDay(day, new Date('2026-12-17T10:12:15Z')), { day, start: '11:15' });
  assert.equal(newTrainingDay(day, new Date('2026-12-17T22:59:00Z')).day, '2026-12-18');
});

test('Napaka povezave se razlikuje od zavrnitve preteklega termina ali zaprtega kluba', () => {
  const message = 'načrtovanje terminov v preteklosti ali v času zaprtja kluba ni mogoče';
  assert.equal(trainingError('P0401'), message);
  assert.equal(trainingError('23514', 'a04_ure'), message);
  assert.notEqual(trainingError(''), message);
});

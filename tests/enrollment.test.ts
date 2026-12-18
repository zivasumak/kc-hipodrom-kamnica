import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enrollmentIssue, isLate } from '../src/logic/enrollment.ts';
import { draftFor, trainingFields, validateTraining } from '../src/logic/training.ts';

const start = '2027-03-28T11:00:00+02:00';
const now = Date.parse(start) - 86400000;
test('Točno 24 ur je redna odjava tudi ob premiku ure', () => {
  assert.equal(isLate(start, now), false);
  assert.equal(isLate(start, now + 1), true);
  assert.equal(isLate(start, now - 1), false);
});
test('Poln termin dovoljuje spremembo želja in odjavo, ne več prijave', () => {
  assert.ok(enrollmentIssue(start, 0, 'prijava', null, null, now));
  for (const op of ['zelje', 'odjava'] as const)
    assert.equal(enrollmentIssue(start, 0, op, null, null, now), undefined);
});
test('Ob začetku se prijava, odjava in urejanje zaprejo', () => {
  for (const op of ['prijava', 'zelje', 'odjava'] as const)
    assert.ok(enrollmentIssue(start, 1, op, null, null, Date.parse(start)));
});
test('Obe želji sta neobvezni in se ne smeta ponoviti', () => {
  for (const [a, b] of [
    [null, null],
    [1, null],
    [null, 1],
    [1, 2],
  ])
    assert.equal(enrollmentIssue(start, 1, 'prijava', a, b, now), undefined);
  assert.ok(enrollmentIssue(start, 1, 'zelje', 1, 1, now));
});
test('Število mest ne spreminja števila konj ali rezervacije', () => {
  const d = {
    ...draftFor('2099-12-01', 't', 1),
    kind: 'jahalna_sola' as const,
    horses: '2',
    seats: '5',
  };
  for (const seats of ['', '0', '-1', '1.2', '2147483648'])
    assert.ok(validateTraining({ ...d, seats }));
  assert.equal(validateTraining(d), undefined);
  assert.equal(trainingFields(d).stevilo_konj, 2);
  assert.equal(trainingFields(d).stevilo_udelezencev, 5);
  assert.equal(trainingFields({ ...d, exclusive: true }).stevilo_konj, null);
  assert.equal(trainingFields({ ...d, kind: 'trening' }).stevilo_udelezencev, null);
});

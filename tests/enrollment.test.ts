import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  choiceIssue,
  matchesTerm,
  tabs,
  filters,
  enrollmentIssue,
  isLate,
} from '../src/logic/enrollment.ts';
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
    seats: '5',
  };
  for (const seats of ['', '0', '-1', '1.2', '2147483648'])
    assert.ok(validateTraining({ ...d, seats }));
  assert.equal(validateTraining(d), undefined);
  assert.equal(trainingFields(d).stevilo_udelezencev, 5);
  assert.equal(trainingFields({ ...d, exclusive: true }).ekskluzivno, true);
  assert.equal(trainingFields({ ...d, kind: 'trening' }).stevilo_udelezencev, 5);
});

test('Trening zahteva način jahanja, pri lastnem konju tudi izbiro konja', () => {
  assert.ok(choiceIssue(undefined, null));
  assert.ok(choiceIssue('lastni', null));
  assert.equal(choiceIssue('lastni', 8), undefined);
  assert.equal(choiceIssue('klubski', null), undefined);
});
test('Razpisani termini in moje prijave podpirajo oba filtra', () => {
  for (const vrsta of ['trening', 'jahalna_sola'] as const) {
    const term = { vrsta, moja: null };
    assert.ok(matchesTerm(term, tabs[0], filters[0]));
    assert.ok(!matchesTerm(term, tabs[1], filters[0]));
    for (const tab of [tabs[0], tabs[1]]) {
      const enrolled = { vrsta, moja: 1 };
      assert.ok(matchesTerm(enrolled, tab, filters[0]));
      assert.equal(matchesTerm(enrolled, tab, filters[1]), vrsta === 'trening');
      assert.equal(matchesTerm(enrolled, tab, filters[2]), vrsta === 'jahalna_sola');
    }
    assert.ok(!matchesTerm(term, tabs[2], filters[0]));
  }
});

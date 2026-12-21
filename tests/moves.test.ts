import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPropose, durationOf, moveLabel, moveStatus } from '../src/logic/moves.ts';
import { draftFor, trainingFields, validateTraining } from '../src/logic/training.ts';

test('Individualni trening zahteva samo člana, običajni in šola ga ne shranita', () => {
  const draft = draftFor('2099-12-22', 'a', 5);
  assert.ok(validateTraining(draft));
  assert.ok(validateTraining({ ...draft, individual: true }));
  const linked = { ...draft, member: 'm', individual: true };
  assert.equal(validateTraining(linked), undefined);
  assert.equal(trainingFields(linked).konj_id, null);
  assert.equal('stevilo_konj' in trainingFields(linked), false);
  assert.equal(trainingFields(linked).clan_id, 'm');
  assert.equal(trainingFields({ ...linked, individual: false }).clan_id, null);
  assert.equal(trainingFields({ ...linked, kind: 'jahalna_sola' }).clan_id, null);
  assert.equal(
    draftFor(draft.day, 'a', 5, { ...trainingFields(linked), id: 1, revizija: 'v', stevilo_konj: null }).individual,
    true,
  );
});
test('Rok je vključen do zadnje milisekunde tudi ob menjavi ure', () => {
  assert.ok(canPropose('2027-03-28T05:00:00', new Date('2027-03-28T01:00:00Z')));
  assert.ok(!canPropose('2027-03-28T05:00:00', new Date('2027-03-28T01:00:00.001Z')));
});
test('Potek v Ljubljani in nespremenjeni zaključeni statusi', () => {
  const t = { stanje: 'čaka', zacetek: '2027-03-28T05:00:00' };
  assert.equal(moveStatus(t, new Date('2027-03-28T02:59:59Z')), 'čaka');
  const start = new Date('2027-03-28T03:00:00Z');
  assert.equal(moveStatus(t, start), 'potekel');
  for (const stanje of ['zavrnjen', 'potrjen', 'umaknjen'])
    assert.equal(moveStatus({ ...t, stanje }, start), stanje);
});
test('Možnosti ohranijo trajanje tudi ob polnoči', () => {
  const duration = durationOf({ zacetek: '2027-12-01T22:45:00', konec: '2027-12-02T00:00:00' });
  assert.equal(duration, '75');
  assert.match(moveLabel('2027-12-03T22:45', duration), /22:45–24:00/);
  assert.match(moveLabel('2027-12-04T06:10', duration), /06:10–07:25/);
});

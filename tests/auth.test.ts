import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emailError, recoveryError } from '../src/logic/auth.ts';

test('E-poštni naslov je obvezen, zunanje presledke prezremo', () => {
  assert.equal(emailError('   '), 'Vnesi e-poštni naslov.');
  for (const email of ['ime', 'ime@', '@klub.si', 'ime@klub', 'ime priimek@klub.si']) {
    assert.equal(emailError(email), 'Preveri e-poštni naslov.');
  }
  assert.equal(emailError(' ime+test@klub.si '), undefined);
});

test('Zahteva za ponastavitev ne razkrije obstoja ali stanja računa', () => {
  assert.equal(recoveryError(null), undefined);
  for (const code of ['user_not_found', 'email_exists', 'user_banned', 'email_not_confirmed'] as const) {
    assert.equal(recoveryError({ code, status: 400 }), undefined);
  }
});

test('Omejitev pošiljanja ločimo od težav s povezavo', () => {
  const limit = recoveryError({ code: undefined, status: 429 });
  assert.match(limit ?? '', /Počakaj/);
  assert.equal(recoveryError({ code: 'over_email_send_rate_limit', status: 400 }), limit);
  assert.equal(recoveryError({ code: 'over_request_rate_limit', status: 400 }), limit);
  assert.match(recoveryError({ code: undefined, status: 0 }) ?? '', /povezavo/);
});

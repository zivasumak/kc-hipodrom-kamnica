import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clock, conflict, overlaps, timeValue } from '../src/logic/schedule.ts';
import type { Session } from '../src/types/demo';

test('Čas v obliki HH:MM se pretvori v decimalne ure', () => {
  assert.equal(timeValue('09:30'), 9.5);
  assert.equal(timeValue('00:00'), 0);
  assert.equal(timeValue('23:59'), 23 + 59 / 60);
});

test('Neveljavne ure, minute in napačen zapis časa vrnejo NaN', () => {
  for (const value of ['24:00', '12:60', '9:30', '09.30', '']) {
    assert.ok(Number.isNaN(timeValue(value)), `Neveljaven čas: "${value}"`);
  }
});

test('Prikaz časa dopolni ure in minute z vodilno ničlo', () => {
  assert.equal(clock(9), '09:00');
  assert.equal(clock(14.25), '14:15');
});

const training: Session = {
  key: 'trening',
  id: 'small',
  day: 14,
  start: 10,
  end: 11,
  name: 'Trening',
  size: 2,
  exclusive: false,
};
const lesson: Session = {
  ...training,
  key: 'sola',
  name: 'Jahalna šola',
  start: 10.5,
  end: 12,
  exclusive: true,
};

test('Termina v istem objektu in na isti dan se delno prekrivata', () => {
  assert.equal(overlaps(training, lesson), true);
});

test('Termina, ki se stikata na meji, se ne prekrivata', () => {
  const next = { ...lesson, start: training.end };
  assert.equal(overlaps(training, next), false);
  assert.equal(overlaps(next, training), false);
});

test('Termina v različnih objektih ali na različna dneva se ne prekrivata', () => {
  assert.equal(overlaps(training, { ...lesson, id: 'large' }), false);
  assert.equal(overlaps(training, { ...lesson, day: 15 }), false);
});

test('Prekrivanje povzroči konflikt, če eden od terminov zahteva izključno uporabo', () => {
  assert.equal(conflict(training, [lesson]), true);
  assert.equal(conflict(lesson, [training]), true);
});

test('Prekrivanje brez izključne uporabe je dovoljeno', () => {
  assert.equal(conflict(training, [{ ...lesson, exclusive: false }]), false);
});

test('Izključna uporaba ne ovira treninga, ki se konča pred začetkom šole', () => {
  assert.equal(conflict({ ...training, start: 9, end: 10 }, [lesson]), false);
});

test('Pri urejanju se termin ne primerja s svojo prejšnjo različico', () => {
  assert.equal(conflict({ ...lesson, start: 11 }, [lesson]), false);
});

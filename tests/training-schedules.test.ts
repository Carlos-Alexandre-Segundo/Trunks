import assert from 'node:assert/strict';
import test from 'node:test';
import { scheduleFor } from '../src/lib/training-schedules.ts';

test('muay thai segue a grade de segunda, quarta e sexta com duas aulas infantis', () => {
  const schedule = scheduleFor('Muay thai');
  assert.deepEqual(schedule.days, ['Segunda', 'Quarta', 'Sexta']);
  assert.deepEqual(
    schedule.slots.map((slot) => slot.time),
    ['06:00', '08:00', '09:00', '17:00', '18:20', '19:30', '20:30'],
  );
  assert.deepEqual(
    schedule.slots.filter((slot) => slot.audience === 'Infantil').map((slot) => slot.time),
    ['09:00', '18:20'],
  );
  assert.equal(schedule.example, false);
});

test('boxe e MMA mantêm os dias e horários de exemplo anteriores', () => {
  for (const modality of ['Boxe', 'MMA']) {
    const schedule = scheduleFor(modality);
    assert.deepEqual(schedule.days, [
      'Segunda',
      'Terça',
      'Quarta',
      'Quinta',
      'Sexta',
      'Sábado',
      'Domingo',
    ]);
    assert.deepEqual(
      schedule.slots.map((slot) => slot.time),
      ['06:00', '07:30', '10:00', '17:00', '18:00', '19:30', '20:30'],
    );
    assert(schedule.slots.every((slot) => !slot.audience));
    assert.equal(schedule.example, true);
  }
});

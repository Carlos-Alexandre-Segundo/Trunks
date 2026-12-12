import assert from 'node:assert/strict';
import test from 'node:test';
import { scheduleFor, slotsForDay, type ScheduleRecord } from '../src/lib/training-schedules.ts';
const row = (changes: Partial<ScheduleRecord> = {}): ScheduleRecord => ({
  id: 1,
  modality: 'Muay Thai',
  lessonType: 'group',
  weekday: 1,
  startTime: '09:00',
  endTime: null,
  audience: 'Infantil',
  active: true,
  ...changes,
});
test('grade usa os dados do banco, ordena dias e horários e distingue modalidade e tipo', () => {
  const rows = [
    row({ id: 2, weekday: 3, startTime: '17:00' }),
    row(),
    row({ id: 3, startTime: '06:00', audience: null }),
    row({ id: 4, modality: 'Boxe' }),
    row({ id: 5, lessonType: 'personal' }),
  ];
  const schedule = scheduleFor(rows, 'Muay thai', 'group');
  assert.deepEqual(schedule.days, ['Segunda', 'Quarta']);
  assert.deepEqual(slotsForDay(schedule, 'Segunda'), [
    { time: '06:00' },
    { time: '09:00', audience: 'Infantil' },
  ]);
  assert.equal(slotsForDay(schedule, 'Quarta')[0].time, '17:00');
});
test('horários editados refletem novos dias e intervalos, e os inativos não aparecem', () => {
  const rows = [
    row({
      lessonType: 'personal',
      weekday: 6,
      startTime: '08:00',
      endTime: '09:30',
      audience: null,
    }),
    row({ id: 2, active: false }),
  ];
  assert.deepEqual(slotsForDay(scheduleFor(rows, 'Muay Thai', 'personal'), 'Sábado'), [
    { time: '08:00', endTime: '09:30' },
  ]);
  assert.deepEqual(scheduleFor(rows, 'Muay Thai', 'group').days, []);
  assert.deepEqual(slotsForDay(scheduleFor(rows, 'Muay Thai', 'personal'), 'Domingo'), []);
  assert.deepEqual(scheduleFor([], 'Boxe', 'personal').days, []);
});

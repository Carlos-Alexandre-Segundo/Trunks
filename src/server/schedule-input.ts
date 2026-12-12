import type { LessonType } from '../lib/training-schedules.ts';
export interface ScheduleInput {
  modality: string;
  lessonType: LessonType;
  weekday: number;
  startTime: string;
  endTime: string | null;
  audience: 'Infantil' | null;
  active: boolean;
}
function invalid(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}
export function scheduleId(id: unknown): number {
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 2147483647)
    invalid('Horário inválido.');
  return id;
}
export function scheduleData(input: unknown): ScheduleInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Horário inválido.');
  const value = input as Record<string, unknown>;
  const modality = typeof value.modality === 'string' ? value.modality.trim() : '';
  if (!modality || modality.length > 20) invalid('Escolha uma modalidade válida.');
  if (value.lessonType !== 'group' && value.lessonType !== 'personal')
    invalid('Escolha o tipo de aula.');
  if (
    typeof value.weekday !== 'number' ||
    !Number.isInteger(value.weekday) ||
    value.weekday < 1 ||
    value.weekday > 7
  )
    invalid('Escolha um dia da semana.');
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (typeof value.startTime !== 'string' || !time.test(value.startTime))
    invalid('Informe um início válido no formato HH:MM.');
  const endTime = value.endTime === '' || value.endTime == null ? null : value.endTime;
  if (
    endTime !== null &&
    (typeof endTime !== 'string' || !time.test(endTime) || endTime <= value.startTime)
  )
    invalid('O término deve ser posterior ao início, no mesmo dia.');
  if (value.lessonType === 'personal' && !endTime) invalid('Informe o término da aula personal.');
  const audience = value.audience === '' || value.audience == null ? null : value.audience;
  if (audience !== null && audience !== 'Infantil') invalid('Escolha o público da aula.');
  if (typeof value.active !== 'boolean') invalid('Informe a situação do horário.');
  return {
    modality,
    lessonType: value.lessonType,
    weekday: value.weekday,
    startTime: value.startTime,
    endTime: endTime as string | null,
    audience,
    active: value.active,
  };
}

export type LessonType = 'group' | 'personal';
export const scheduleDayNames = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
  'Domingo',
];
export interface ScheduleRecord {
  id: number;
  modality: string;
  lessonType: LessonType;
  weekday: number;
  startTime: string;
  endTime: string | null;
  audience: 'Infantil' | null;
  active: boolean;
}
interface ScheduleSlot {
  time: string;
  endTime?: string;
  audience?: 'Infantil';
}
interface TrainingSchedule {
  days: string[];
  slots: ScheduleSlot[];
  slotsByDay: Record<string, ScheduleSlot[]>;
}
export function slotsForDay(schedule: TrainingSchedule, day: string): ScheduleSlot[] {
  return schedule.slotsByDay[day] ?? [];
}
export function scheduleFor(
  records: ScheduleRecord[],
  modality: string,
  lessonType: LessonType,
): TrainingSchedule {
  const rows = records
    .filter(
      (row) =>
        row.active &&
        row.modality.toLocaleLowerCase('pt-BR') === modality.toLocaleLowerCase('pt-BR') &&
        row.lessonType === lessonType,
    )
    .sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime));
  const slotsByDay: Record<string, ScheduleSlot[]> = {};
  for (const row of rows) {
    const day = scheduleDayNames[row.weekday - 1];
    if (!day) continue;
    (slotsByDay[day] ??= []).push({
      time: row.startTime,
      ...(row.endTime ? { endTime: row.endTime } : {}),
      ...(row.audience ? { audience: row.audience } : {}),
    });
  }
  const days = Object.keys(slotsByDay);
  return { days, slots: slotsByDay[days[0]] ?? [], slotsByDay };
}

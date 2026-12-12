import { prisma } from './prisma';
import type { ScheduleRecord } from '../lib/training-schedules';
import type { ScheduleInput } from './schedule-input';
export async function listSchedules(includeInactive = false): Promise<ScheduleRecord[]> {
  const rows = await prisma().classSchedule.findMany({
    where: includeInactive ? {} : { active: true },
    orderBy: [
      { modalityName: 'asc' },
      { lessonType: 'asc' },
      { weekday: 'asc' },
      { startTime: 'asc' },
    ],
  });
  return rows.map(({ modalityName, lessonType, audience, ...row }) => ({
    ...row,
    modality: modalityName,
    lessonType: lessonType as ScheduleRecord['lessonType'],
    audience: audience as ScheduleRecord['audience'],
  }));
}
export async function saveSchedule(
  input: ScheduleInput,
  id: number | null,
): Promise<number | null> {
  const modality = await prisma().modality.findUnique({
    where: { name: input.modality },
    select: { name: true },
  });
  if (!modality)
    throw Object.assign(new Error('Escolha uma modalidade cadastrada.'), { status: 400 });
  const { modality: _, ...rest } = input;
  const data = { ...rest, modalityName: modality.name };
  if (id === null) return (await prisma().classSchedule.create({ data, select: { id: true } })).id;
  const result = await prisma().classSchedule.updateMany({ where: { id }, data });
  return result.count ? id : null;
}

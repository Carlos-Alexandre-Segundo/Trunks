interface ScheduleSlot {
  time: string;
  audience?: 'Infantil';
}
interface TrainingSchedule {
  days: string[];
  slots: ScheduleSlot[];
  example: boolean;
}
const muayThaiSchedule: TrainingSchedule = {
  days: ['Segunda', 'Quarta', 'Sexta'],
  slots: [
    { time: '06:00' },
    { time: '08:00' },
    { time: '09:00', audience: 'Infantil' },
    { time: '17:00' },
    { time: '18:20', audience: 'Infantil' },
    { time: '19:30' },
    { time: '20:30' },
  ],
  example: false,
};
const exampleSchedule: TrainingSchedule = {
  days: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
  slots: ['06:00', '07:30', '10:00', '17:00', '18:00', '19:30', '20:30'].map((time) => ({ time })),
  example: true,
};
export function scheduleFor(modality: string): TrainingSchedule {
  return modality === 'Muay thai' ? muayThaiSchedule : exampleSchedule;
}

export const trainingModalities = ['Boxe', 'Muay thai', 'MMA'] as const;
export interface EnrollmentChoice {
  planId: number;
  modality: string;
  billingDay: number;
}
export function enrollmentChoice(input: Record<string, unknown>): EnrollmentChoice {
  const planId = Number(input.planId);
  const billingDay = Number(input.billingDay);
  const modality = typeof input.modality === 'string' ? input.modality : '';
  if (!trainingModalities.includes(modality as (typeof trainingModalities)[number]))
    throw Object.assign(new Error('Escolha uma modalidade.'), { status: 400 });
  if (!Number.isSafeInteger(planId) || planId < 1 || planId > 2147483647)
    throw Object.assign(new Error('Escolha um plano disponível.'), { status: 400 });
  if (!Number.isInteger(billingDay) || billingDay < 1 || billingDay > 31)
    throw Object.assign(new Error('Escolha o dia de vencimento entre 1 e 31.'), { status: 400 });
  return { planId, modality, billingDay };
}
export function billingDate(year: number, month: number, billingDay: number) {
  if (!Number.isInteger(billingDay) || billingDay < 1 || billingDay > 31)
    throw new Error('Dia de vencimento inválido.');
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(billingDay, last)))
    .toISOString()
    .slice(0, 10);
}
export function firstBillingDate(today: string, billingDay: number) {
  const [year, month] = today.split('-').map(Number);
  const current = billingDate(year, month, billingDay);
  return current >= today ? current : billingDate(year, month + 1, billingDay);
}
export function nextBillingDate(previous: string, billingDay: number) {
  const [year, month] = previous.split('-').map(Number);
  return billingDate(year, month + 1, billingDay);
}

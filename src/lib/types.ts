export interface Plan {
  id: string;
  modality: string;
  format: string;
  title: string;
  schedule: string;
  frequency: string;
  price_cents: number | null;
  billing: string;
  location: string;
  active: number;
}
export interface Inquiry {
  id: string;
  name: string;
  contact: string;
  modality: string;
  format: string;
  plan_title: string;
  preferred_schedule: string;
  goal: string;
  created_at: string;
  status: string;
}
export interface FightVideo {
  fight_id: string;
  url: string;
}
export interface Catalog {
  plans: Plan[];
  videos: FightVideo[];
}
export const modalities = ['Boxe', 'Muay thai', 'MMA'] as const;
export const formats = ['Individual', 'Em grupo'] as const;
export const billings = ['Mensal', 'Por aula', 'Por pacote'] as const;
export const statuses = ['Novo', 'Em contato', 'Concluído'] as const;
export const money = (p: Pick<Plan, 'price_cents' | 'billing'>) =>
  p.price_cents === null
    ? 'Valor sob consulta'
    : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
        p.price_cents / 100,
      ) +
      ' · ' +
      p.billing.toLowerCase();

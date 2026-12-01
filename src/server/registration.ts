import { enrollmentChoice, type EnrollmentChoice } from '../lib/billing.ts';
import { randomBytes } from 'node:crypto';
import { CODE_RESEND_SECONDS } from '../lib/verification.ts';

export interface NewStudent {
  name: string;
  cpf: string;
  email: string;
  contact: string;
  roleName: 'ALUNO';
  status: 'INATIVO';
  password: string;
}

function invalid(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}
function field(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    invalid(`Preencha ${label} corretamente.`);
  return value.trim();
}
export function registrationData(value: unknown): NewStudent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Cadastro inválido.');
  const input = value as Record<string, unknown>;
  const name = field(input.name, 'o nome', 100);
  if (name.length < 2) invalid('Informe seu nome completo.');
  const rawCpf = field(input.cpf, 'o CPF', 20);
  if (/[^0-9.\s-]/.test(rawCpf)) invalid('CPF inválido.');
  const cpf = rawCpf.replace(/\D/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) invalid('CPF inválido.');
  for (const length of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i);
    const digit = ((sum * 10) % 11) % 10;
    if (digit !== Number(cpf[length])) invalid('CPF inválido.');
  }
  const email = field(input.email, 'o e-mail', 150).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('E-mail inválido.');
  const rawContact = field(input.contact, 'o telefone', 50);
  if (/[^0-9+()\s.-]/.test(rawContact)) invalid('Telefone inválido.');
  const contact = rawContact.replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(contact)) invalid('Informe um telefone com DDD.');
  if (input.consent !== true) invalid('Confirme o uso dos dados para realizar o cadastro.');
  return {
    name,
    cpf,
    email,
    contact,
    roleName: 'ALUNO',
    status: 'INATIVO',
    // Não é um hash de senha válido: primeiro acesso só será liberado após a verificação.
    password: `!pending:${randomBytes(32).toString('hex')}`,
  };
}

export function registrationHandler(
  create: (student: NewStudent, choice?: EnrollmentChoice) => Promise<unknown>,
  requirePlan = false,
) {
  // shortcut: limite por processo nesta etapa local; usar contador compartilhado antes de escalar réplicas.
  let windowStart = 0;
  let attempts = 0;
  const reply = (body: unknown, status: number, retryAfter?: number) =>
    Response.json(body, {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      },
    });
  return async function POST(request: Request) {
    try {
      if (!allowedRegistrationOrigin(request))
        return reply({ error: 'Origem não autorizada.' }, 403);
      if (!request.headers.get('content-type')?.includes('application/json'))
        return reply({ error: 'Envie os dados em JSON.' }, 415);
      if (Date.now() - windowStart >= 60000) {
        windowStart = Date.now();
        attempts = 0;
      }
      if (++attempts > 10)
        return reply({ error: 'Muitas tentativas de cadastro. Aguarde um minuto.' }, 429);
      const raw = await request.text();
      if (raw.length > 12000) return reply({ error: 'Cadastro muito extenso.' }, 413);
      let input: unknown;
      try {
        input = JSON.parse(raw);
      } catch {
        return reply({ error: 'Cadastro inválido.' }, 400);
      }
      await create(
        registrationData(input),
        requirePlan ? enrollmentChoice(input as Record<string, unknown>) : undefined,
      );
      return reply(
        { registered: true, verificationPending: true, retryAfter: CODE_RESEND_SECONDS },
        201,
      );
    } catch (error) {
      const failure = error as Error & { status?: number; code?: string; retryAfter?: number };
      if (failure.status)
        return reply(
          { error: failure.message, retryAfter: failure.retryAfter },
          failure.status,
          failure.retryAfter,
        );
      if (failure.code === 'P2002')
        return reply({ error: 'Já existe um cadastro com esse CPF ou e-mail.' }, 409);
      return reply(
        { error: 'Não foi possível realizar o cadastro. Tente novamente mais tarde.' },
        503,
      );
    }
  };
}

export function allowedRegistrationOrigin(request: Request) {
  const url = new URL(request.url);
  const origins = new Set([process.env.APP_ORIGIN || url.origin]);
  if (['localhost', '127.0.0.1'].includes(url.hostname)) {
    const port = url.port ? `:${url.port}` : '';
    origins.add(`http://localhost${port}`);
    origins.add(`http://127.0.0.1${port}`);
  }
  return origins.has(request.headers.get('origin') || '');
}

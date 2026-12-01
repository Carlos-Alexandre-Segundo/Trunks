import type { EnrollmentChoice } from '../lib/billing.ts';
import { randomInt } from 'node:crypto';
import { CODE_RESEND_SECONDS, codeResendRemaining } from '../lib/verification.ts';
import type { NewStudent } from './registration.ts';
import { VerificationEmailError } from './verification-email.ts';
import {
  accountToken,
  codeDigest,
  equal,
  fingerprint,
  hashAccountPassword,
  readAccountToken,
  validateNewPassword,
  verifyAccountPassword,
} from './account-security.ts';

export interface Account {
  id: number;
  name: string;
  email: string;
  password: string;
  status: string;
  roleName: string;
  authCode: string | null;
  authCodeCreatedAt: Date | null;
}
export interface AccountRepository {
  findByEmail(email: string): Promise<Account | null>;
  findById(id: number): Promise<Account | null>;
  create(student: NewStudent, choice?: EnrollmentChoice): Promise<Account>;
  choosePlan?(id: number, choice: EnrollmentChoice): Promise<void>;
  setCode(account: Account, digest: string, createdAt: Date): Promise<boolean>;
  consumeCode(account: Account): Promise<boolean>;
  clearCode(id: number, digest: string): Promise<void>;
  activate(
    id: number,
    pendingPassword: string,
    passwordHash: string,
    expectedStatus: string,
  ): Promise<boolean>;
}
function fail(message: string, status = 400, retryAfter?: number): never {
  throw Object.assign(new Error(message), { status, retryAfter });
}
export function normalizedEmail(value: unknown) {
  if (
    typeof value !== 'string' ||
    value.trim().length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  )
    fail('Informe um e-mail válido.');
  return value.trim().toLowerCase();
}
function pending(account: Account | null): account is Account {
  return (
    !!account &&
    account.roleName === 'ALUNO' &&
    ['INATIVO', 'ATIVO'].includes(account.status) &&
    account.password.startsWith('!pending:')
  );
}
export function createAccountService(
  repo: AccountRepository,
  send: (email: string, code: string) => Promise<void>,
  now = Date.now,
) {
  async function sendCode(emailValue: unknown) {
    const email = normalizedEmail(emailValue);
    const user = await repo.findByEmail(email);
    if (!pending(user)) return;
    const remaining = user.authCodeCreatedAt
      ? codeResendRemaining(user.authCodeCreatedAt.getTime(), now())
      : 0;
    if (remaining > 0)
      fail(
        `Aguarde ${remaining} segundos para reenviar o código. O intervalo mínimo é de 30 segundos.`,
        429,
        remaining,
      );
    const code = String(randomInt(100000, 1000000));
    const digest = codeDigest(email, code);
    if (!(await repo.setCode(user, digest, new Date(now())))) {
      const latest = await repo.findById(user.id);
      const wait = latest?.authCodeCreatedAt
        ? Math.max(1, codeResendRemaining(latest.authCodeCreatedAt.getTime(), now()))
        : CODE_RESEND_SECONDS;
      fail(
        `Aguarde ${wait} segundos para reenviar o código. O intervalo mínimo é de 30 segundos.`,
        429,
        wait,
      );
    }
    try {
      await send(email, code);
    } catch (error) {
      await repo.clearCode(user.id, digest);
      if (error instanceof VerificationEmailError) fail(error.message, 503, CODE_RESEND_SECONDS);
      fail(
        'Não foi possível enviar o código. Tente novamente após 30 segundos.',
        503,
        CODE_RESEND_SECONDS,
      );
    }
  }
  return {
    async register(student: NewStudent, choice?: EnrollmentChoice) {
      let user = await repo.findByEmail(student.email);
      const existing = !!user;
      if (!user) user = await repo.create(student, choice);
      else if (!pending(user))
        fail('Este cadastro já existe. Entre com sua senha ou solicite o primeiro acesso.', 409);
      if (existing && choice && repo.choosePlan) await repo.choosePlan(user.id, choice);
      await sendCode(user.email);
    },
    sendCode,
    async verify(emailValue: unknown, code: unknown) {
      const email = normalizedEmail(emailValue);
      if (typeof code !== 'string' || !/^\d{6}$/.test(code))
        fail('Digite os seis números do código.');
      const user = await repo.findByEmail(email);
      if (
        !pending(user) ||
        !user.authCode ||
        !user.authCodeCreatedAt ||
        now() - user.authCodeCreatedAt.getTime() >= 10 * 60000
      )
        fail('Código inválido ou expirado. Solicite um novo.');
      // Consumo atômico limita cada código a uma tentativa, inclusive em múltiplas instâncias.
      if (!(await repo.consumeCode(user)) || !equal(user.authCode, codeDigest(email, code)))
        fail('Código inválido ou já utilizado. Solicite um novo.');
      return accountToken(user.id, user.password, 'setup', now());
    },
    async complete(token: string | undefined, password: unknown, confirmation: unknown) {
      const grant = readAccountToken(token, 'setup', now());
      if (!grant) fail('Verifique seu e-mail novamente para criar a senha.', 401);
      const user = await repo.findById(grant.id);
      if (!pending(user) || !equal(fingerprint(user.password), grant.version))
        fail('Esta verificação já foi utilizada ou expirou.', 401);
      const hash = await hashAccountPassword(validateNewPassword(password, confirmation));
      if (!(await repo.activate(user.id, user.password, hash, user.status)))
        fail('Esta verificação já foi utilizada.', 409);
      return { token: accountToken(user.id, hash, 'session', now()), redirect: '/aluno' };
    },
    async login(emailValue: unknown, password: unknown) {
      const email = normalizedEmail(emailValue);
      if (typeof password !== 'string' || password.length > 128)
        fail('E-mail ou senha incorretos.', 401);
      const user = await repo.findByEmail(email);
      if (
        !user ||
        user.status !== 'ATIVO' ||
        !['ALUNO', 'PROFESSOR', 'ADMIN'].includes(user.roleName) ||
        !(await verifyAccountPassword(password, user.password))
      )
        fail('E-mail ou senha incorretos. Se for seu primeiro acesso, verifique seu e-mail.', 401);
      return {
        token: accountToken(user.id, user.password, 'session', now()),
        redirect: user.roleName === 'ALUNO' ? '/aluno' : '/dashboard',
      };
    },
    async session(token: string | undefined) {
      const claim = readAccountToken(token, 'session', now());
      if (!claim) return null;
      const user = await repo.findById(claim.id);
      return user &&
        user.status === 'ATIVO' &&
        ['ALUNO', 'PROFESSOR', 'ADMIN'].includes(user.roleName) &&
        equal(fingerprint(user.password), claim.version)
        ? user
        : null;
    },
  };
}

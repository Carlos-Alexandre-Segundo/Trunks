import assert from 'node:assert/strict';
import { verificationEmailHTML } from '../src/server/verification-email-template.ts';
import { codeResendRemaining } from '../src/lib/verification.ts';
import { api, ApiError } from '../src/lib/client-api.ts';
import { reserveCodeWhere, consumeCodeWhere } from '../src/server/account-code-conditions.ts';
import test from 'node:test';
import {
  createAccountService,
  type Account,
  type AccountRepository,
} from '../src/server/account-service.ts';
import { registrationData } from '../src/server/registration.ts';
import {
  accountToken,
  readAccountToken,
  hashAccountPassword,
  verifyAccountPassword,
} from '../src/server/account-security.ts';
import {
  sendVerificationEmail,
  verificationConfiguration,
} from '../src/server/verification-email.ts';

process.env.SESSION_SECRET = 'test-account-secret-longer-than-thirty-two-characters';
const input = {
  name: 'Aluno Teste',
  cpf: '52998224725',
  email: 'aluno@example.com',
  contact: '69999999999',
  consent: true,
};
function fixture() {
  let time = Date.UTC(2026, 10, 25, 15);
  let user: Account | null = null;
  const sent: { email: string; code: string }[] = [];
  const clone = () => (user ? { ...user } : null);
  const same = (value: Account) =>
    user?.id === value.id &&
    user.password === value.password &&
    user.authCode === value.authCode &&
    user.authCodeCreatedAt?.getTime() === value.authCodeCreatedAt?.getTime();
  const repo: AccountRepository = {
    async findByEmail(email) {
      return user?.email === email ? clone() : null;
    },
    async findById(id) {
      return user?.id === id ? clone() : null;
    },
    async create(student) {
      user = { ...student, id: 1, authCode: null, authCodeCreatedAt: null };
      return { ...user };
    },
    async setCode(account, digest, date) {
      if (!same(account)) return false;
      user!.authCode = digest;
      user!.authCodeCreatedAt = date;
      return true;
    },
    async consumeCode(account) {
      if (!same(account)) return false;
      user!.authCode = null;
      return true;
    },
    async clearCode(id, digest) {
      if (user?.id === id && user.authCode === digest) user.authCode = null;
    },
    async activate(id, pending, hash, expectedStatus) {
      if (user?.id !== id || user.password !== pending || user.status !== expectedStatus)
        return false;
      user.password = hash;
      user.status = 'ATIVO';
      user.authCode = null;
      user.authCodeCreatedAt = null;
      return true;
    },
  };
  const service = createAccountService(
    repo,
    async (email, code) => {
      sent.push({ email, code });
    },
    () => time,
  );
  return {
    service,
    repo,
    sent,
    user: clone,
    setStatus: (status: string) => {
      if (user) user.status = status;
    },
    advance: (ms: number) => {
      time += ms;
    },
    now: () => time,
  };
}

test('primeiro acesso: envio, código de uso único, confirmação de senha e sessão', async () => {
  const f = fixture();
  await f.service.register(registrationData(input));
  assert.equal(f.sent.length, 1);
  assert.equal(f.user()?.status, 'INATIVO');
  assert.equal(f.user()?.roleName, 'ALUNO');
  assert.notEqual(f.user()?.authCode, f.sent[0].code);
  await assert.rejects(() => f.service.complete(undefined, 'senha-segura-123', 'senha-segura-123'));
  const token = await f.service.verify(input.email, f.sent[0].code);
  await assert.rejects(() => f.service.verify(input.email, f.sent[0].code));
  await assert.rejects(() => f.service.complete(token, 'senha-segura-123', 'outra-senha'));
  assert.equal(f.user()?.status, 'INATIVO');
  const result = await f.service.complete(token, 'senha-segura-123', 'senha-segura-123');
  assert.equal(result.redirect, '/aluno');
  assert.equal(f.user()?.status, 'ATIVO');
  assert.notEqual(f.user()?.password, 'senha-segura-123');
  assert.equal((await f.service.session(result.token))?.id, 1);
  await assert.rejects(() => f.service.complete(token, 'outra-senha-456', 'outra-senha-456'));
  assert.equal((await f.service.login(input.email, 'senha-segura-123')).redirect, '/aluno');
  await assert.rejects(() => f.service.login(input.email, 'senha-incorreta'));
  assert.equal(await f.service.session(result.token + 'alterado'), null);
  f.advance(8 * 3600000);
  assert.equal(await f.service.session(result.token), null);
});

test('códigos expiram, erro consome tentativa e reenvio respeita intervalo', async () => {
  const f = fixture();
  await f.service.register(registrationData(input));
  await assert.rejects(() => f.service.sendCode(input.email), /Aguarde/);
  const wrong = f.sent[0].code === '000000' ? '111111' : '000000';
  await assert.rejects(() => f.service.verify(input.email, wrong));
  await assert.rejects(() => f.service.verify(input.email, f.sent[0].code));
  f.advance(30001);
  await f.service.sendCode(input.email);
  assert.equal(f.sent.length, 2);
  f.advance(10 * 60000);
  await assert.rejects(() => f.service.verify(input.email, f.sent[1].code), /expirado/);
  await f.service.sendCode(input.email);
  const token = await f.service.verify(input.email, f.sent[2].code);
  f.advance(10 * 60000);
  await assert.rejects(
    () => f.service.complete(token, 'senha-valida-123', 'senha-valida-123'),
    /Verifique/,
  );
});

test('falha no envio preserva cadastro pendente e invalida o código não entregue', async () => {
  const f = fixture();
  const service = createAccountService(
    f.repo,
    async () => {
      throw new Error('Falha do provedor');
    },
    f.now,
  );
  await assert.rejects(() => service.register(registrationData(input)), /enviar/);
  assert.equal(f.user()?.status, 'INATIVO');
  assert.equal(f.user()?.authCode, null);
  f.advance(30001);
  await f.service.register(registrationData(input));
  assert.equal(f.sent.length, 1);
  await f.service.sendCode('inexistente@example.com');
  assert.equal(f.sent.length, 1);
});

test('senhas usam salt, papéis são lidos do banco e alteração invalida sessão', async () => {
  const hash = await hashAccountPassword('senha-segura-123');
  assert(await verifyAccountPassword('senha-segura-123', hash));
  assert(!(await verifyAccountPassword('senha-incorreta', hash)));
  assert(!(await verifyAccountPassword('senha-segura-123', 'senha-segura-123')));
  assert.notEqual(hash, await hashAccountPassword('senha-segura-123'));
  const f = fixture();
  await f.repo.create({ ...registrationData(input), password: hash });
  await f.repo.activate(1, hash, hash, 'INATIVO');
  const token = accountToken(1, hash, 'session', f.now());
  assert.equal(readAccountToken(token, 'setup', f.now()), null);
  const professor = { ...f.user()!, roleName: 'PROFESSOR' };
  const service = createAccountService(
    {
      ...f.repo,
      async findByEmail() {
        return professor;
      },
      async findById() {
        return professor;
      },
    },
    async () => {},
    f.now,
  );
  assert.equal((await service.login(input.email, 'senha-segura-123')).redirect, '/dashboard');
  professor.status = 'INATIVO';
  assert.equal(await service.session(token), null);
  await assert.rejects(() => service.login(input.email, 'senha-segura-123'));
  professor.status = 'ATIVO';
  professor.password = 'senha-alterada';
  assert.equal(await service.session(token), null);
});

test('transportador Resend envia somente pelo servidor e trata falhas sem expor chave', async () => {
  const original = globalThis.fetch;
  const oldKey = process.env.RESEND_API_KEY;
  const oldFrom = process.env.RESEND_FROM;
  process.env.RESEND_API_KEY = 're_chave-ficticia-de-teste';
  process.env.RESEND_FROM = 'CT Teste <teste@example.com>';
  try {
    let body: Record<string, unknown> = {};
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'https://api.resend.com/emails');
      body = JSON.parse(String(options?.body));
      return Response.json({ id: 'teste' });
    };
    await sendVerificationEmail('aluno@example.com', '123456');
    assert.deepEqual(body.to, ['aluno@example.com']);
    assert(String(body.text).includes('123456'));
    assert(String(body.html).includes('123456'));
    assert(String(body.html).includes('Confirme seu e-mail.'));
    assert(String(body.html).includes('lang="pt-BR"'));
    globalThis.fetch = async () =>
      Response.json({ message: 'credencial-ficticia' }, { status: 403 });
    await assert.rejects(
      () => sendVerificationEmail('aluno@example.com', '123456'),
      /Falha no envio/,
    );
  } finally {
    globalThis.fetch = original;
    if (oldKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = oldKey;
    if (oldFrom === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = oldFrom;
  }
});

test('verificação e ativação concorrentes só podem ser consumidas uma vez', async () => {
  const f = fixture();
  await f.service.register(registrationData(input));
  const attempts = await Promise.allSettled([
    f.service.verify(input.email, f.sent[0].code),
    f.service.verify(input.email, f.sent[0].code),
  ]);
  const successful = attempts.filter((value) => value.status === 'fulfilled');
  assert.equal(successful.length, 1);
  const token = (successful[0] as PromiseFulfilledResult<string>).value;
  const completions = await Promise.allSettled([
    f.service.complete(token, 'senha-segura-123', 'senha-segura-123'),
    f.service.complete(token, 'outra-senha-456', 'outra-senha-456'),
  ]);
  assert.equal(completions.filter((value) => value.status === 'fulfilled').length, 1);
  assert.equal(f.user()?.status, 'ATIVO');
});

test('remetente inválido é rejeitado antes de enviar e sem expor valores', async () => {
  const original = process.env.RESEND_FROM;
  const oldKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = 're_teste';
  try {
    process.env.RESEND_FROM = 'CT Trunks <dominio-invalido>';
    assert.throws(() => verificationConfiguration(), /e-mail válido/);
    process.env.RESEND_FROM = 'CT Trunks <acesso@example.com>';
    assert.equal(verificationConfiguration().from, 'CT Trunks <acesso@example.com>');
    process.env.RESEND_FROM = 'acesso@example.com';
    assert.equal(verificationConfiguration().from, 'acesso@example.com');
  } finally {
    if (original === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = original;
    if (oldKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = oldKey;
  }
});

test('condições de código toleram precisão DATETIME sem perder cooldown e consumo único', () => {
  const createdAt = new Date('2026-11-25T15:00:00.003Z');
  const user: Account = {
    id: 1,
    name: 'Teste',
    email: 'teste@example.com',
    password: '!pending:teste',
    roleName: 'ALUNO',
    status: 'INATIVO',
    authCode: 'abcdef',
    authCodeCreatedAt: createdAt,
  };
  const actualSqlTime = Date.parse('2026-11-25T15:00:00.000Z') + 1000 / 300;
  assert.notEqual(actualSqlTime, createdAt.getTime());
  const consume = consumeCodeWhere(user);
  assert(actualSqlTime >= consume.authCodeCreatedAt.gte.getTime());
  assert(actualSqlTime < consume.authCodeCreatedAt.lt.getTime());
  assert.equal(consume.authCode, user.authCode);
  assert.equal(consume.password, user.password);
  const reserve = reserveCodeWhere(user, new Date(createdAt.getTime() + 31000));
  assert(reserve.OR.some((value) => value.authCodeCreatedAt === null));
  const cutoff = reserve.OR.find((value) => value.authCodeCreatedAt !== null)?.authCodeCreatedAt
    ?.lte;
  assert(cutoff && actualSqlTime <= cutoff.getTime());
  assert(Date.now() > cutoff.getTime());
  assert.equal(reserve.authCode, user.authCode);
  assert.equal(reserve.status, 'INATIVO');
});

test('reenvio é bloqueado até 30 segundos completos e devolve tempo restante', async () => {
  const f = fixture();
  await f.service.register(registrationData(input));
  await assert.rejects(
    () => f.service.sendCode(input.email),
    (error: unknown) => {
      assert.equal((error as { retryAfter: number }).retryAfter, 30);
      return true;
    },
  );
  f.advance(29999);
  await assert.rejects(
    () => f.service.sendCode(input.email),
    (error: unknown) => {
      assert.equal((error as { retryAfter: number }).retryAfter, 1);
      return true;
    },
  );
  assert.equal(f.sent.length, 1);
  f.advance(1);
  await f.service.sendCode(input.email);
  assert.equal(f.sent.length, 2);
  assert.equal(codeResendRemaining(1000, 1000), 30);
  assert.equal(codeResendRemaining(1000, 30999), 1);
  assert.equal(codeResendRemaining(1000, 31000), 0);
});

test('cliente recebe Retry-After sem descartar a mensagem da API', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      Response.json(
        { error: 'Aguarde 17 segundos.' },
        { status: 429, headers: { 'Retry-After': '17' } },
      );
    await assert.rejects(
      () => api('/api/account/send-code'),
      (error: unknown) => {
        assert(error instanceof ApiError);
        assert.equal(error.retryAfter, 17);
        assert.equal(error.status, 429);
        assert.equal(error.message, 'Aguarde 17 segundos.');
        return true;
      },
    );
  } finally {
    globalThis.fetch = original;
  }
});

test('template de e-mail preserva zeros e rejeita conteúdo fora do código numérico', () => {
  assert(verificationEmailHTML('000123').includes('000123'));
  assert.throws(() => verificationEmailHTML('<img>'));
  assert.throws(() => verificationEmailHTML('12345'));
});

test('aluno ativado pelo painel ainda precisa verificar e-mail e criar senha', async () => {
  const f = fixture();
  await f.service.register(registrationData(input));
  f.setStatus('ATIVO');
  await assert.rejects(() => f.service.login(input.email, 'senha-segura-123'));
  f.advance(30000);
  await f.service.sendCode(input.email);
  const token = await f.service.verify(input.email, f.sent.at(-1)!.code);
  await f.service.complete(token, 'senha-segura-123', 'senha-segura-123');
  const login = await f.service.login(input.email, 'senha-segura-123');
  assert.ok(await f.service.session(login.token));
  f.setStatus('INATIVO');
  assert.equal(await f.service.session(login.token), null);
  await assert.rejects(() => f.service.login(input.email, 'senha-segura-123'));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  registrationData,
  registrationHandler,
  type NewStudent,
} from '../src/server/registration.ts';

const valid = {
  name: 'Aluno de Teste',
  cpf: '529.982.247-25',
  email: 'ALUNO@example.com',
  contact: '(69) 99999-9999',
  consent: true,
};
function request(body: unknown, origin = 'http://localhost:3000') {
  return new Request('http://localhost:3000/api/register', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('cadastro valida dados e impede escolha de perfil ou senha pelo cliente', () => {
  const student = registrationData({
    ...valid,
    roleName: 'ADMIN',
    status: 'ATIVO',
    password: 'senha-cliente',
  });
  assert.equal(student.roleName, 'ALUNO');
  assert.equal(student.status, 'INATIVO');
  assert.equal(student.email, 'aluno@example.com');
  assert.equal(student.cpf, '52998224725');
  assert.equal(student.contact, '69999999999');
  assert(student.password.startsWith('!pending:'));
  assert.notEqual(student.password, registrationData(valid).password);
  for (const changes of [
    { cpf: '11111111111' },
    { cpf: '52998224726' },
    { cpf: 'x52998224725' },
    { email: 'invalido' },
    { contact: '1234' },
    { consent: false },
    { name: 'a'.repeat(101) },
    { email: 'a'.repeat(151) },
  ])
    assert.throws(() => registrationData({ ...valid, ...changes }));
});

test('cadastro persiste somente campos autorizados e não devolve dados sensíveis', async () => {
  const saved: NewStudent[] = [];
  const handle = registrationHandler(async (student) => {
    saved.push(student);
    return { id: 123 };
  });
  const response = await handle(request(valid));
  assert.equal(response.status, 201);
  assert.equal(saved.length, 1);
  assert.deepEqual(await response.json(), {
    registered: true,
    verificationPending: true,
    retryAfter: 30,
  });
  assert.equal((await handle(request(valid, 'https://outro-site.test'))).status, 403);
  assert.equal((await handle(request({ ...valid, cpf: '123' }))).status, 400);
  assert.equal(saved.length, 1);
  const duplicate = registrationHandler(async () => {
    throw { code: 'P2002' };
  });
  assert.equal((await duplicate(request(valid))).status, 409);
  const unavailable = registrationHandler(async () => {
    throw new Error('credencial-secreta');
  });
  const failure = await unavailable(request(valid));
  assert.equal(failure.status, 503);
  assert(!(await failure.text()).includes('credencial-secreta'));
});

test('cadastro limita tentativas sem gravar dados inválidos', async () => {
  let writes = 0;
  const handle = registrationHandler(async () => {
    writes++;
  });
  for (let i = 0; i < 10; i++) assert.equal((await handle(request({}))).status, 400);
  assert.equal((await handle(request(valid))).status, 429);
  assert.equal(writes, 0);
});

test('cadastro permite os endereços locais explícitos e rejeita Host forjado', async () => {
  const handle = registrationHandler(async () => {
    throw new Error('Não deve gravar');
  });
  const local = new Request('http://localhost:3000/api/register', {
    method: 'POST',
    headers: { origin: 'http://127.0.0.1:3000', 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal((await handle(local)).status, 400);
  const forged = new Request('http://localhost:3000/api/register', {
    method: 'POST',
    headers: {
      host: 'outro-site.test',
      origin: 'https://outro-site.test',
      'content-type': 'application/json',
    },
    body: '{}',
  });
  assert.equal((await handle(forged)).status, 403);
});

test('cadastro público exige escolha de plano e vencimento antes de persistir', async () => {
  let calls = 0;
  const handle = registrationHandler(async (_student, choice) => {
    calls++;
    assert.deepEqual(choice, { planId: 2, modality: 'MMA', billingDay: 31 });
  }, true);
  assert.equal((await handle(request(valid))).status, 400);
  assert.equal(calls, 0);
  assert.equal(
    (await handle(request({ ...valid, planId: 2, modality: 'MMA', billingDay: 31 }))).status,
    201,
  );
  assert.equal(calls, 1);
});

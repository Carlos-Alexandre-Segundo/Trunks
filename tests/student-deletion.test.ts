import assert from 'node:assert/strict';
import test from 'node:test';
import { studentDeletionHandler } from '../src/server/student-deletion.ts';

function request(input: unknown, origin = 'http://localhost:3000') {
  return new Request('http://localhost:3000/api/dashboard/catalog', {
    method: 'DELETE',
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

test('exclusão exige sessão autorizada e origem permitida antes de acessar o banco', async () => {
  let accessed = false;
  const store = {
    remove: async () => {
      accessed = true;
      return 1;
    },
    exists: async () => true,
  };
  assert.equal(
    (await studentDeletionHandler(store, async () => false)(request({ id: 'db-user-12' }))).status,
    403,
  );
  assert.equal(
    (
      await studentDeletionHandler(
        store,
        async () => true,
      )(request({ id: 'db-user-12' }, 'https://outro.example'))
    ).status,
    403,
  );
  assert.equal(accessed, false);
});

test('IDs inválidos são rejeitados sem excluir registros', async () => {
  let accessed = false;
  const handler = studentDeletionHandler(
    {
      remove: async () => {
        accessed = true;
        return 1;
      },
      exists: async () => true,
    },
    async () => true,
  );
  for (const input of [
    null,
    [],
    {},
    { id: 'db-plan-1' },
    { id: 'db-user-0' },
    { id: 'db-user-2147483648' },
  ]) {
    assert.equal((await handler(request(input))).status, 400);
  }
  assert.equal(accessed, false);
});

test('exclui somente o aluno solicitado e não devolve informações pessoais', async () => {
  let deletedId = 0;
  const handler = studentDeletionHandler(
    {
      remove: async (id) => {
        deletedId = id;
        return 1;
      },
      exists: async () => false,
    },
    async () => true,
  );
  const response = await handler(request({ id: 'db-user-12' }));
  assert.equal(response.status, 200);
  assert.equal(deletedId, 12);
  assert.deepEqual(await response.json(), { deleted: true });
});

test('aluno vinculado é preservado e aluno inexistente retorna 404', async () => {
  for (const exists of [true, false]) {
    const handler = studentDeletionHandler(
      { remove: async () => 0, exists: async () => exists },
      async () => true,
    );
    const response = await handler(request({ id: 'db-user-12' }));
    assert.equal(response.status, exists ? 409 : 404);
    if (exists) assert.match((await response.json()).error, /histórico/);
  }
});

test('vínculo criado concorrentemente bloqueia exclusão e falhas não expõem o banco', async () => {
  for (const code of ['P2003', 'OUTRO']) {
    const handler = studentDeletionHandler(
      {
        remove: async () => {
          throw Object.assign(new Error('segredo-do-banco'), { code });
        },
        exists: async () => false,
      },
      async () => true,
    );
    const response = await handler(request({ id: 'db-user-12' }));
    assert.equal(response.status, code === 'P2003' ? 409 : 503);
    assert.equal((await response.text()).includes('segredo-do-banco'), false);
  }
});

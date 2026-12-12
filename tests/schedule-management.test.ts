import assert from 'node:assert/strict';
import test from 'node:test';
import { scheduleData, scheduleId } from '../src/server/schedule-input.ts';
import { scheduleHandlers } from '../src/server/schedule-handlers.ts';
const valid = {
  modality: 'Muay Thai',
  lessonType: 'personal',
  weekday: 2,
  startTime: '08:00',
  endTime: '09:00',
  audience: null,
  active: true,
};
function request(input: unknown, method = 'POST', origin = 'http://localhost:3000') {
  return new Request('http://localhost:3000/api/dashboard/schedules', {
    method,
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}
function fixture(authorized = true) {
  const writes: unknown[] = [];
  const handlers = scheduleHandlers(
    {
      list: async () => ({ schedules: [], modalities: [] }),
      save: async (data, id) => {
        writes.push({ data, id });
        return id ?? 3;
      },
    },
    async () => authorized,
  );
  return { handlers, writes };
}
test('horários validam dia, tipo, formato, público e intervalo antes de gravar', () => {
  assert.deepEqual(scheduleData(valid), valid);
  for (const input of [
    null,
    [],
    { ...valid, weekday: 0 },
    { ...valid, weekday: 8 },
    { ...valid, weekday: 1.5 },
    { ...valid, startTime: '24:00' },
    { ...valid, startTime: '8:00' },
    { ...valid, endTime: '07:00' },
    { ...valid, endTime: '08:00' },
    { ...valid, endTime: null },
    { ...valid, lessonType: 'invalid' },
    { ...valid, active: 'true' },
    { ...valid, audience: 'invalid' },
  ])
    assert.throws(() => scheduleData(input));
  assert.equal(scheduleData({ ...valid, lessonType: 'group', endTime: '' }).endTime, null);
  for (const id of [0, -1, '1', 1.5, 2147483648]) assert.throws(() => scheduleId(id));
});
test('API exige autorização e origem permitida, inclusive antes de ler ou gravar', async () => {
  const denied = fixture(false);
  assert.equal((await denied.handlers.GET()).status, 403);
  assert.equal((await denied.handlers.POST(request(valid))).status, 403);
  assert.equal(denied.writes.length, 0);
  const allowed = fixture();
  assert.equal(
    (await allowed.handlers.POST(request(valid, 'POST', 'https://outro.example'))).status,
    403,
  );
  assert.equal(allowed.writes.length, 0);
});
test('API cria e edita o horário solicitado, incluindo a inativação', async () => {
  const { handlers, writes } = fixture();
  assert.equal((await handlers.POST(request(valid))).status, 201);
  assert.equal(
    (await handlers.PATCH(request({ ...valid, id: 42, active: false }, 'PATCH'))).status,
    200,
  );
  assert.deepEqual(writes, [
    { data: valid, id: null },
    { data: { ...valid, active: false }, id: 42 },
  ]);
  assert.equal((await handlers.PATCH(request({ ...valid, id: 0 }, 'PATCH'))).status, 400);
  assert.equal(writes.length, 2);
});
test('API rejeita duplicatas e erros sem expor detalhes do banco', async () => {
  for (const [error, status] of [
    [{ code: 'P2002' }, 409],
    [new Error('senha privada'), 503],
  ] as const) {
    const handlers = scheduleHandlers(
      {
        list: async () => ({ schedules: [], modalities: [] }),
        save: async () => {
          throw error;
        },
      },
      async () => true,
    );
    const response = await handlers.POST(request(valid));
    assert.equal(response.status, status);
    assert(!JSON.stringify(await response.json()).includes('senha privada'));
  }
  const missing = scheduleHandlers(
    { list: async () => ({ schedules: [], modalities: [] }), save: async () => null },
    async () => true,
  );
  assert.equal((await missing.PATCH(request({ ...valid, id: 1 }, 'PATCH'))).status, 404);
});

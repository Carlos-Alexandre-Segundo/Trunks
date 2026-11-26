import assert from 'node:assert/strict';
import test from 'node:test';
import { planData, studentStatusData } from '../src/server/dashboard-input.ts';

test('planos respeitam os limites das colunas SQL e preservam centavos', () => {
  assert.deepEqual(planData({ name: ' Mensal ', price: '150.25', timesPerWeek: '3' }), {
    name: 'Mensal',
    price: '150.25',
    timesPerWeek: '3',
  });
  assert.equal(
    planData({ name: 'Plano', price: '99999999.99', timesPerWeek: '7' }).price,
    '99999999.99',
  );
  for (const price of ['0', '-1', '100000000', '10.005', 'NaN', '1e2', '']) {
    assert.throws(() => planData({ name: 'Plano', price, timesPerWeek: '3' }));
  }
  for (const timesPerWeek of ['0', '8', '10', 'tres', '']) {
    assert.throws(() => planData({ name: 'Plano', price: '100', timesPerWeek }));
  }
  assert.throws(() => planData({ name: 'a'.repeat(51), price: '100', timesPerWeek: '3' }));
});

test('alteração de situação exige ID de aluno e booleano explícito', () => {
  assert.deepEqual(studentStatusData({ id: 'db-user-12', active: true }), {
    id: 12,
    status: 'ATIVO',
  });
  assert.deepEqual(studentStatusData({ id: 'db-user-12', active: false }), {
    id: 12,
    status: 'INATIVO',
  });
  for (const input of [
    null,
    [],
    {},
    { id: 'db-plan-1', active: true },
    { id: 'db-user-0', active: true },
    { id: 'db-user-1', active: 'false' },
    { id: 'db-user-99999999999999', active: false },
  ])
    assert.throws(() => studentStatusData(input));
});

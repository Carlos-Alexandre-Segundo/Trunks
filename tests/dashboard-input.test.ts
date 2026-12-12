import assert from 'node:assert/strict';
import test from 'node:test';
import {
  planData,
  planEditData,
  planStatusData,
  studentStatusData,
} from '../src/server/dashboard-input.ts';

test('planos respeitam os limites das colunas SQL e preservam centavos', () => {
  assert.deepEqual(
    planData({ modality: 'MMA', name: ' Mensal ', price: '150.25', timesPerWeek: '3' }),
    {
      name: 'Mensal',
      price: '150.25',
      timesPerWeek: '3',
      modality: 'MMA',
    },
  );
  assert.equal(
    planData({ modality: 'MMA', name: 'Plano', price: '99999999.99', timesPerWeek: '7' }).price,
    '99999999.99',
  );
  for (const price of ['0', '-1', '100000000', '10.005', 'NaN', '1e2', '']) {
    assert.throws(() => planData({ modality: 'MMA', name: 'Plano', price, timesPerWeek: '3' }));
  }
  for (const timesPerWeek of ['0', '8', '10', 'tres', '']) {
    assert.throws(() => planData({ modality: 'MMA', name: 'Plano', price: '100', timesPerWeek }));
  }
  assert.throws(() =>
    planData({ modality: 'MMA', name: 'a'.repeat(51), price: '100', timesPerWeek: '3' }),
  );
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

test('edição de plano exige administrador e valida ID e todos os campos', () => {
  const input = {
    id: 'db-plan-2',
    name: 'Mensal',
    price: '180.50',
    timesPerWeek: '3',
    modality: 'MMA',
    roleName: 'ADMIN',
  };
  assert.deepEqual(planEditData(input, 'ADMIN'), {
    id: 2,
    data: { name: 'Mensal', price: '180.50', timesPerWeek: '3', modality: 'MMA' },
  });
  for (const role of ['PROFESSOR', 'ALUNO', undefined])
    assert.throws(() => planEditData(input, role), { status: 403 });
  for (const change of [
    { id: 'db-user-2' },
    { id: 'db-plan-0' },
    { id: 'db-plan-2147483648' },
    { price: '-10' },
    { modality: '' },
    { timesPerWeek: '8' },
  ])
    assert.throws(() => planEditData({ ...input, ...change }, 'ADMIN'));
});

test('situação dos planos exige ADMIN, identificador válido e booleano explícito', () => {
  assert.deepEqual(planStatusData({ id: 'db-plan-2', active: false }, 'ADMIN'), {
    id: 2,
    active: false,
  });
  assert.equal(planStatusData({ id: 'db-plan-2', active: true }, 'ADMIN').active, true);
  for (const role of ['PROFESSOR', 'ALUNO', undefined])
    assert.throws(() => planStatusData({ id: 'db-plan-2', active: false }, role), { status: 403 });
  for (const change of [
    { id: 'db-user-2' },
    { id: 'db-plan-0' },
    { id: 'db-plan-2147483648' },
    { active: 'false' },
    { active: null },
  ])
    assert.throws(() => planStatusData({ id: 'db-plan-2', active: false, ...change }, 'ADMIN'));
});

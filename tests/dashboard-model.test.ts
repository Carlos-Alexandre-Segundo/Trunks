import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAction,
  usersByStatus,
  emptyData,
  mergeDashboardCatalog,
  invoiceStatus,
  readDashboard,
  type DashboardData,
} from '../src/lib/dashboard-model.ts';

function enrolled(): DashboardData {
  let data = applyAction(emptyData(), {
    type: 'student',
    value: { id: 's1', name: 'Aluno de teste', contact: '69999999999', email: '', active: true },
  });
  data = applyAction(data, {
    type: 'plan',
    value: {
      id: 'p1',
      name: 'Boxe mensal',
      modality: 'Boxe',
      frequency: '3 aulas por semana',
      price: 18000,
      active: true,
    },
  });
  return applyAction(data, {
    type: 'enrollment',
    value: {
      id: 'm1',
      studentId: 's1',
      planId: 'p1',
      price: 15000,
      start: '2020-01-01',
      active: true,
    },
    invoice: {
      id: 'i1',
      enrollmentId: 'm1',
      month: '2020-01',
      due: '2020-01-10',
      amount: 15000,
      cancelled: false,
    },
  });
}

test('matrícula preserva valor contratado e emite a primeira mensalidade', () => {
  const data = enrolled();
  assert.equal(data.plans[0].price, 18000);
  assert.equal(data.enrollments[0].price, 15000);
  assert.equal(data.invoices[0].amount, 15000);
  assert.equal(invoiceStatus(data, data.invoices[0], '2020-01-09'), 'Em aberto');
  assert.equal(invoiceStatus(data, data.invoices[0], '2020-01-11'), 'Atrasada');
  assert.throws(
    () => applyAction(data, { type: 'invoice', value: { ...data.invoices[0], id: 'duplicate' } }),
    /Já existe/,
  );
});

test('recebimento integral quita mensalidade sem duplicar ou cancelar pagamento', () => {
  const data = enrolled();
  const payment = { id: 'r1', invoiceId: 'i1', amount: 15000, date: '2020-01-11', method: 'Pix' };
  assert.throws(
    () => applyAction(data, { type: 'payment', value: { ...payment, amount: 100 } }),
    /Confira/,
  );
  const paid = applyAction(data, { type: 'payment', value: payment });
  assert.equal(invoiceStatus(paid, paid.invoices[0], '2020-01-12'), 'Paga');
  assert.throws(
    () => applyAction(paid, { type: 'payment', value: { ...payment, id: 'r2' } }),
    /já foi paga/,
  );
  assert.throws(() => applyAction(paid, { type: 'cancelInvoice', id: 'i1' }), /não pode/);
  assert.deepEqual(readDashboard(JSON.stringify(paid)), paid);
});

test('encerrar e inativar preserva histórico e bloqueia novas cobranças da matrícula encerrada', () => {
  let data = applyAction(enrolled(), { type: 'endEnrollment', id: 'm1' });
  data = applyAction(data, { type: 'toggleStudent', id: 's1' });
  assert.equal(data.invoices.length, 1);
  assert.equal(data.enrollments[0].active, false);
  assert.equal(data.students[0].active, false);
  assert.throws(
    () =>
      applyAction(data, {
        type: 'invoice',
        value: { ...data.invoices[0], id: 'i2', month: '2020-02' },
      }),
    /matrícula ativa/,
  );
});

test('dados inválidos ou referências quebradas não são carregados', () => {
  assert.throws(() => readDashboard('{broken'));
  assert.throws(() => readDashboard(JSON.stringify({ ...emptyData(), version: 2 })));
  assert.throws(
    () => readDashboard(JSON.stringify({ ...enrolled(), students: [] })),
    /inconsistente/,
  );
  assert.throws(() => readDashboard(JSON.stringify({ ...enrolled(), plans: [{ price: -1 }] })));
  assert.throws(() =>
    applyAction(emptyData(), {
      type: 'student',
      value: { id: 's', name: '', contact: '', email: '', active: true },
    }),
  );
});

test('sincronizar banco preserva referências locais e não recria alunos excluídos sem vínculos', () => {
  const data = enrolled();
  data.students.push({ ...data.students[0], id: 'db-user-999' });
  const incoming = { ...data.students[0], id: 'db-user-12', name: 'Aluno do banco' };
  const merged = mergeDashboardCatalog(data, { students: [incoming], plans: [] });
  assert.equal(
    merged.students.some((student) => student.id === 'db-user-999'),
    false,
  );
  assert.equal(
    merged.students.some((student) => student.id === 's1'),
    true,
  );
  assert.equal(
    merged.plans.some((plan) => plan.id === 'p1'),
    true,
  );
  assert.equal(
    merged.students.some((student) => student.id === 'db-user-12'),
    true,
  );
  assert.deepEqual(readDashboard(JSON.stringify(merged)), merged);
  const updated = mergeDashboardCatalog(merged, {
    students: [{ ...incoming, active: false }],
    plans: [],
  });
  assert.equal(updated.students.filter((student) => student.id === incoming.id).length, 1);
  assert.equal(updated.students.find((student) => student.id === incoming.id)?.active, false);
});

test('exclusão local remove apenas aluno sem vínculos e mantém histórico inclusive encerrado', () => {
  const data = enrolled();
  assert.throws(() => applyAction(data, { type: 'deleteStudent', id: 's1' }), /histórico/);
  const ended = applyAction(data, { type: 'endEnrollment', id: 'm1' });
  assert.throws(() => applyAction(ended, { type: 'deleteStudent', id: 's1' }), /histórico/);
  const added = applyAction(data, {
    type: 'student',
    value: { id: 's2', name: 'Aluno avulso', contact: '69999999999', email: '', active: false },
  });
  const result = applyAction(added, { type: 'deleteStudent', id: 's2' });
  assert.deepEqual(result.students, data.students);
  assert.deepEqual(result.enrollments, data.enrollments);
  assert.deepEqual(result.invoices, data.invoices);
  assert.equal(added.students.length, 2);
});

test('catálogo elimina planos locais avulsos e preserva apenas referências de histórico', () => {
  const data = enrolled();
  data.plans.push({ ...data.plans[0], id: 'local-plan-old', name: 'Boxe Essencial' });
  const actual = { ...data.plans[0], id: 'db-plan-2', name: 'Personal Boxe' };
  const merged = mergeDashboardCatalog(data, { students: [], plans: [actual] });
  assert.equal(
    merged.plans.some((plan) => plan.id === 'local-plan-old'),
    false,
  );
  assert.equal(
    merged.plans.some((plan) => plan.id === 'p1'),
    true,
  );
  assert.deepEqual(
    merged.plans.filter((plan) => plan.id.startsWith('db-plan-')),
    [actual],
  );
  assert.deepEqual(readDashboard(JSON.stringify(merged)), merged);
});

test('usuários ativos de todos os perfis ficam juntos e inativação preserva histórico', () => {
  const data = enrolled();
  data.students.push(
    { id: 'admin', name: 'Admin', email: '', contact: '', active: true, roleName: 'ADMIN' },
    {
      id: 'teacher',
      name: 'Professor',
      email: '',
      contact: '',
      active: true,
      roleName: 'PROFESSOR',
    },
    { id: 'inactive', name: 'Inativo', email: '', contact: '', active: false, roleName: 'ALUNO' },
  );
  assert.deepEqual(
    usersByStatus(data.students).map((user) => user.id),
    ['s1', 'admin', 'teacher'],
  );
  assert.deepEqual(
    usersByStatus(data.students, true).map((user) => user.id),
    ['inactive'],
  );
  assert.equal(usersByStatus(data.students, false, 'PROFESSOR')[0].id, 'teacher');
  const inactive = applyAction(data, { type: 'toggleStudent', id: 's1' });
  assert(!usersByStatus(inactive.students).some((user) => user.id === 's1'));
  assert(usersByStatus(inactive.students, true).some((user) => user.id === 's1'));
  assert.deepEqual(inactive.invoices, data.invoices);
  assert.deepEqual(inactive.payments, data.payments);
  assert.deepEqual(inactive.enrollments, data.enrollments);
  const active = applyAction(inactive, { type: 'toggleStudent', id: 's1' });
  assert(usersByStatus(active.students).some((user) => user.id === 's1'));
  assert(!usersByStatus(active.students, true).some((user) => user.id === 's1'));
});

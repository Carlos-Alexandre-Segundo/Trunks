import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAction,
  emptyData,
  withoutDemoData,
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

function legacyDemo(): DashboardData {
  const base = enrolled();
  return {
    version: 1,
    students: base.students.map((item) => ({ ...item, id: 'demo-student-1' })),
    plans: base.plans.map((item) => ({ ...item, id: 'demo-plan-boxe' })),
    enrollments: base.enrollments.map((item) => ({
      ...item,
      id: 'demo-enrollment-1',
      studentId: 'demo-student-1',
      planId: 'demo-plan-boxe',
    })),
    invoices: base.invoices.map((item) => ({
      ...item,
      id: 'demo-invoice-1',
      enrollmentId: 'demo-enrollment-1',
    })),
    payments: [
      {
        id: 'demo-payment-1',
        invoiceId: 'demo-invoice-1',
        amount: 15000,
        date: '2020-01-10',
        method: 'Pix',
      },
    ],
  };
}

test('remove exemplos antigos de todas as coleções sem recriá-los ou apagar cadastros próprios', () => {
  const existing = enrolled();
  const demo = legacyDemo();
  assert.deepEqual(withoutDemoData(demo), emptyData());
  const mixed: DashboardData = {
    version: 1,
    students: [...existing.students, ...demo.students],
    plans: [...existing.plans, ...demo.plans],
    enrollments: [...existing.enrollments, ...demo.enrollments],
    invoices: [...existing.invoices, ...demo.invoices],
    payments: [...existing.payments, ...demo.payments],
  };
  const clean = withoutDemoData(readDashboard(JSON.stringify(mixed)));
  assert.deepEqual(clean, existing);
  assert.equal(withoutDemoData(clean), clean);
  assert.equal(mixed.students.length, 2);
});

test('limpa exemplos sem bloquear cadastros próprios que dependem de registros antigos', () => {
  const data = legacyDemo();
  data.enrollments.push({ ...data.enrollments[0], id: 'matricula-propria' });
  const original = JSON.stringify(data);
  const cleaned = withoutDemoData(data);
  assert.equal(cleaned.enrollments.length, 1);
  assert.equal(cleaned.enrollments[0].id, 'matricula-propria');
  assert.equal(cleaned.students.length, 1);
  assert.equal(cleaned.plans.length, 1);
  assert.equal(cleaned.invoices.length, 0);
  assert.equal(cleaned.payments.length, 0);
  assert.deepEqual(readDashboard(JSON.stringify(cleaned)), cleaned);
  assert.equal(withoutDemoData(cleaned), cleaned);
  assert.equal(JSON.stringify(data), original);
});

test('recebimento próprio preserva toda a cadeia de histórico e o valor recebido', () => {
  const data = legacyDemo();
  data.payments[0].id = 'recebimento-proprio';
  const cleaned = withoutDemoData(data);
  assert.deepEqual(cleaned, data);
  assert.equal(cleaned.payments[0].amount, 15000);
  assert.deepEqual(readDashboard(JSON.stringify(cleaned)), cleaned);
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

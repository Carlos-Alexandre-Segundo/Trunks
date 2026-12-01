import assert from 'node:assert/strict';
import test from 'node:test';
import {
  billingDate,
  firstBillingDate,
  nextBillingDate,
  enrollmentChoice,
} from '../src/lib/billing.ts';

test('vencimento mantém o dia escolhido após meses curtos e virada do ano', () => {
  assert.equal(billingDate(2027, 2, 31), '2027-02-28');
  assert.equal(billingDate(2028, 2, 31), '2028-02-29');
  assert.equal(nextBillingDate('2027-02-28', 31), '2027-03-31');
  assert.equal(nextBillingDate('2026-12-31', 10), '2027-01-10');
  assert.equal(firstBillingDate('2026-12-01', 1), '2026-12-01');
  assert.equal(firstBillingDate('2026-12-20', 10), '2027-01-10');
  assert.equal(firstBillingDate('2027-02-28', 31), '2027-02-28');
});
test('cadastro exige plano, modalidade e dia entre 1 e 31', () => {
  const valid = { planId: '2', modality: 'MMA', billingDay: '15' };
  assert.deepEqual(enrollmentChoice(valid), { planId: 2, modality: 'MMA', billingDay: 15 });
  for (const change of [
    { billingDay: 0 },
    { billingDay: 32 },
    { billingDay: 1.5 },
    { planId: '' },
    { planId: 2147483648 },
    { modality: 'Outro' },
  ])
    assert.throws(() => enrollmentChoice({ ...valid, ...change }));
});

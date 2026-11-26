import assert from 'node:assert/strict';
import test from 'node:test';
import { writeVerificationDigits } from '../src/lib/verification-input.ts';

test('código avança ao digitar, preserva zeros e substitui dígitos', () => {
  const empty = Array(6).fill('');
  const first = writeVerificationDigits(empty, '0', 0);
  assert.deepEqual(first, { digits: ['0', '', '', '', '', ''], focus: 1 });
  const second = writeVerificationDigits(first.digits, '2', 1);
  assert.equal(second.focus, 2);
  assert.equal(second.digits.join(''), '02');
  const replaced = writeVerificationDigits(second.digits, '9', 0);
  assert.equal(replaced.digits.join(''), '92');
  assert.deepEqual(empty, Array(6).fill(''));
});

test('colar ou preencher automaticamente distribui seis números e respeita os limites', () => {
  const empty = Array(6).fill('');
  const full = writeVerificationDigits(empty, '012 345', 3);
  assert.deepEqual(full, { digits: ['0', '1', '2', '3', '4', '5'], focus: 5 });
  assert.equal(writeVerificationDigits(empty, '123456789', 0).digits.join(''), '123456');
  assert.deepEqual(writeVerificationDigits(empty, 'abc', 0), { digits: empty, focus: 0 });
  assert.deepEqual(writeVerificationDigits(empty, '89', 5), {
    digits: ['', '', '', '', '', '8'],
    focus: 5,
  });
});

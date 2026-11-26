import assert from 'node:assert/strict';
import test from 'node:test';
import { cpfMask, phoneDigits, maskInput } from '../src/lib/input-masks.ts';

test('CPF recebe mascara progressiva e telefone aceita apenas numeros', () => {
  assert.equal(cpfMask(''), '');
  assert.equal(cpfMask('1234'), '123.4');
  assert.equal(cpfMask('1234567'), '123.456.7');
  assert.equal(cpfMask('52998224725'), '529.982.247-25');
  assert.equal(cpfMask('abc529.982.247-25999'), '529.982.247-25');
  assert.equal(phoneDigits('+55 (69) 99999-9999abc'), '5569999999999');
  assert.equal(phoneDigits('abc'), '');
  assert.equal(phoneDigits('1'.repeat(20)).length, 15);
});

test('mascara preserva a posicao de edicao no meio do CPF', () => {
  let position = -1;
  const input = {
    value: '529198224725',
    selectionStart: 4,
    setSelectionRange(start: number) {
      position = start;
    },
  };
  maskInput(input, cpfMask);
  assert.equal(input.value, '529.198.224-72');
  assert.equal(position, 5);
});

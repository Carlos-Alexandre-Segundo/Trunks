import assert from 'node:assert/strict';
import test from 'node:test';
import { transitionDuration } from '../src/lib/transition-duration.ts';

test('remoção aguarda a maior transição e respeita teclado e movimento reduzido', () => {
  assert.equal(transitionDuration('0.22s, 0.22s'), 220);
  assert.equal(transitionDuration('80ms, 0s'), 80);
  assert.equal(transitionDuration('0s, 0s'), 0);
  assert.equal(transitionDuration('0.14s, 220ms'), 220);
  assert.equal(transitionDuration(''), 0);
});

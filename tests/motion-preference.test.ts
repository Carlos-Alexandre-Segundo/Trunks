import assert from 'node:assert/strict';
import test from 'node:test';
import { observeMotionPreference } from '../src/lib/motion-preference.ts';

test('observa movimento reduzido e remove listeners nas duas APIs dos navegadores', () => {
  for (const modern of [true, false]) {
    const calls: string[] = [];
    const query = modern
      ? {
          addEventListener: () => calls.push('add'),
          removeEventListener: () => calls.push('remove'),
        }
      : { addListener: () => calls.push('add'), removeListener: () => calls.push('remove') };
    const stop = observeMotionPreference(query as unknown as MediaQueryList, () => {});
    assert.deepEqual(calls, ['add']);
    stop();
    assert.deepEqual(calls, ['add', 'remove']);
  }
});

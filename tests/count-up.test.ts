import assert from 'node:assert/strict';
import test from 'node:test';
import { countUpValue, countUpProgress } from '../src/lib/count-up.ts';

test('contagem começa em zero, cresce sem ultrapassar o alvo e termina no valor real', () => {
  for (const target of [0, 1, 3, 4, 5, 20, 60]) {
    assert.equal(countUpValue(target, 0), 0);
    assert.equal(countUpValue(target, 1), target);
    assert.equal(countUpValue(target, -1), 0);
    assert.equal(countUpValue(target, 2), target);
    let previous = 0;
    for (let step = 0; step <= 100; step++) {
      const value = countUpValue(target, step / 100);
      assert(Number.isInteger(value) && value >= previous && value <= target);
      previous = value;
    }
  }
});

test('barras e números usam o mesmo progresso e valores baixos só completam no final', () => {
  assert.equal(countUpProgress(0), 0);
  assert.equal(countUpProgress(1), 1);
  assert.equal(countUpValue(1, 0.9), 0);
  assert.equal(countUpValue(1, 1), 1);
  for (let step = 0; step <= 100; step++) {
    const progress = step / 100;
    const fraction = countUpProgress(progress);
    assert.equal(countUpValue(60, progress), Math.floor(60 * fraction));
    assert(fraction >= 0 && fraction <= 1);
  }
});

test('cartel avança em intervalos constantes, sem prolongar o penúltimo valor', () => {
  for (const target of [4, 5]) {
    for (let step = 0; step < target; step++) {
      assert.equal(countUpValue(target, (step + 0.01) / target), step);
      assert.equal(countUpValue(target, (step + 0.99) / target), step);
    }
    assert.equal(countUpValue(target, 1), target);
  }
  assert.equal(countUpProgress(0.5), 0.5);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { universeFantasyOpacity } from '../src/lib/universe-motion.ts';

test('rolagem começa no Trunks, termina no João e reverte sem saltos', () => {
  assert.equal(universeFantasyOpacity(200, 3000), 1);
  assert.equal(universeFantasyOpacity(0, 3000), 1);
  assert.equal(universeFantasyOpacity(-360, 3000), 1);
  assert(Math.abs(universeFantasyOpacity(-1410, 3000) - 0.5) < 0.000001);
  assert.equal(universeFantasyOpacity(-2460, 3000), 0);
  assert.equal(universeFantasyOpacity(-4000, 3000), 0);
  let previous = 1;
  for (let position = 0; position <= 3000; position += 25) {
    const value = universeFantasyOpacity(-position, 3000);
    assert(value >= 0 && value <= previous);
    previous = value;
  }
  assert(Number.isFinite(universeFantasyOpacity(0, 0)));
});

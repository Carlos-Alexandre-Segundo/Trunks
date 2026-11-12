import assert from 'node:assert/strict';
import test from 'node:test';
import { portraitVisibility } from '../src/lib/portrait-motion.ts';

test('retrato aparece e desaparece progressivamente em desktop e celular', () => {
  for (const [viewport, header] of [[768, 88], [844, 75], [568, 75]]) {
    const distance = (viewport - header) * 0.35;
    assert.equal(portraitVisibility(viewport, viewport + 500, viewport, header), 0);
    assert.equal(portraitVisibility(header + 20, viewport - 20, viewport, header), 1);
    assert.equal(portraitVisibility(-500, header, viewport, header), 0);
    assert(Math.abs(portraitVisibility(viewport - distance / 2, viewport + 500, viewport, header) - 0.5) < 0.000001);
    assert(Math.abs(portraitVisibility(-500, header + distance / 2, viewport, header) - 0.5) < 0.000001);
  }
  assert.equal(portraitVisibility(0, 0, 0, 0), 0);
});

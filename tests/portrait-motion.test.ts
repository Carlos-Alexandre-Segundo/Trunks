import assert from 'node:assert/strict';
import test from 'node:test';
import { portraitVisibility, helmetProgress } from '../src/lib/portrait-motion.ts';

test('imagem completa ao chegar à seção, mantendo a entrada tardia em desktop e celular', () => {
  for (const [viewport, header] of [
    [768, 88],
    [844, 75],
    [568, 75],
  ]) {
    const area = viewport - header;
    const bottom = viewport + area;
    const start = header + area * 0.35;
    assert.equal(portraitVisibility(viewport, bottom, viewport, header), 0);
    assert.equal(portraitVisibility(header + area * 0.6, bottom, viewport, header), 0);
    assert.equal(helmetProgress(start, viewport, header), 0);
    assert(Math.abs(helmetProgress((start + header + 12) / 2, viewport, header) - 0.5) < 0.000001);
    assert.equal(helmetProgress(header + 12, viewport, header), 1);
    assert.equal(helmetProgress(header, viewport, header), 1);
    assert.equal(helmetProgress(header - 100, viewport, header), 1);
    // Inclui o padding de 70px do retrato e a folga da âncora sob o cabeçalho.
    assert.equal(portraitVisibility(header + 78, bottom, viewport, header), 1);
    assert.equal(portraitVisibility(-500, header, viewport, header), 0);
  }
  assert(Number.isFinite(portraitVisibility(0, 0, 0, 0)));
  assert(Number.isFinite(helmetProgress(0, 0, 0)));
});

test('elmo acompanha o retrato empilhado no celular em vez da seção com padding', () => {
  for (const viewport of [568, 667, 844, 932]) {
    const header = 75;
    const start = header + (viewport - header) * 0.35;
    assert.equal(helmetProgress(start, viewport, header), 0);
    const middle = (start + header + 12) / 2;
    assert(Math.abs(helmetProgress(middle, viewport, header) - 0.5) < 0.000001);
    assert.equal(helmetProgress(header + 12, viewport, header), 1);
    assert(
      helmetProgress(middle - 112, viewport, header) > helmetProgress(middle, viewport, header),
    );
  }
});

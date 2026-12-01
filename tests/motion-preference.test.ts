import assert from 'node:assert/strict';
import test from 'node:test';
import {
  observeMotionPreference,
  shouldReduceScrollMotion,
  scrollMotionPreference,
  setScrollEffectsEnabled,
} from '../src/lib/motion-preference.ts';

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

test('movimento reduzido mantém imagens estáticas até a escolha explícita do visitante', () => {
  assert.equal(shouldReduceScrollMotion(true, false), true);
  assert.equal(shouldReduceScrollMotion(true, true), false);
  assert.equal(shouldReduceScrollMotion(false, false), false);
  assert.equal(shouldReduceScrollMotion(false, true), false);
});

test('ativação manual sincroniza os dois efeitos e permite voltar ao modo reduzido', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const target = new EventTarget();
  const query = { matches: true, addEventListener() {}, removeEventListener() {} };
  const memory = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      matchMedia: () => query,
      sessionStorage: {
        getItem: (key: string) => memory.get(key),
        setItem: (key: string, value: string) => memory.set(key, value),
      },
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
      dispatchEvent: target.dispatchEvent.bind(target),
    },
  });
  try {
    setScrollEffectsEnabled(false);
    const portrait = scrollMotionPreference();
    const universe = scrollMotionPreference();
    assert.equal(portrait.matches, true);
    let notifications = 0;
    const stop = portrait.subscribe(() => notifications++);
    setScrollEffectsEnabled(true);
    assert.equal(portrait.matches, false);
    assert.equal(universe.matches, false);
    assert.equal(portrait.systemReduced, true);
    assert.equal(scrollMotionPreference().matches, false);
    setScrollEffectsEnabled(false);
    assert.equal(universe.matches, true);
    assert.equal(notifications, 2);
    stop();
    setScrollEffectsEnabled(true);
    assert.equal(notifications, 2);
  } finally {
    setScrollEffectsEnabled(false);
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

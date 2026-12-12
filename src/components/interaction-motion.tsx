'use client';
import { useEffect } from 'react';

export default function InteractionMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => {
      if (root.dataset.motionInput !== 'pointer') root.dataset.motionInput = 'pointer';
    };
    const keyboard = () => {
      root.dataset.motionInput = 'keyboard';
    };
    root.dataset.motionInput = 'keyboard';
    window.addEventListener('pointerdown', pointer, true);
    window.addEventListener('pointerover', pointer, { capture: true, passive: true });
    window.addEventListener('keydown', keyboard, true);
    return () => {
      window.removeEventListener('pointerdown', pointer, true);
      window.removeEventListener('pointerover', pointer, true);
      window.removeEventListener('keydown', keyboard, true);
      delete root.dataset.motionInput;
    };
  }, []);
  return null;
}

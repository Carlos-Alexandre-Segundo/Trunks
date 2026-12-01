'use client';
import { useEffect, useState } from 'react';
import { scrollMotionPreference, setScrollEffectsEnabled } from '@/lib/motion-preference';

export default function ScrollEffectsControl() {
  const [state, setState] = useState({ visible: false, enabled: false });
  useEffect(() => {
    const preference = scrollMotionPreference();
    const update = () =>
      setState({ visible: preference.systemReduced, enabled: !preference.matches });
    update();
    return preference.subscribe(update);
  }, []);
  if (!state.visible) return null;
  return (
    <div className="scroll-effects-control">
      <p>
        {state.enabled
          ? 'Efeitos de rolagem ativados.'
          : 'Seu dispositivo está usando movimento reduzido.'}
      </p>
      <button
        type="button"
        aria-pressed={state.enabled}
        onClick={() => setScrollEffectsEnabled(!state.enabled)}
      >
        {state.enabled ? 'Desativar efeitos' : 'Ativar efeitos de rolagem'}
      </button>
    </div>
  );
}

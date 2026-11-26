'use client';
import './verification-code-input.css';

import { useRef, useState, type KeyboardEvent } from 'react';
import { writeVerificationDigits } from '../lib/verification-input';

export default function VerificationCodeInput() {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function focus(index: number) {
    inputs.current[index]?.focus();
    inputs.current[index]?.select();
  }
  function write(value: string, index: number) {
    const result = writeVerificationDigits(digits, value, index);
    setDigits(result.digits);
    focus(result.focus);
  }
  function key(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      write(event.key, index);
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      const target = event.key === 'Backspace' && !digits[index] ? Math.max(0, index - 1) : index;
      const next = [...digits];
      next[target] = '';
      setDigits(next);
      focus(event.key === 'Backspace' ? Math.max(0, index - 1) : index);
    } else if (event.key.length === 1) {
      event.preventDefault();
    } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      focus(
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? 5
            : Math.max(0, Math.min(5, index + (event.key === 'ArrowLeft' ? -1 : 1))),
      );
    }
  }
  return (
    <fieldset className="verification-code-field">
      <legend>Código de verificação</legend>
      <div className="verification-code-slots">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputs.current[index] = element;
            }}
            className="verification-code-digit"
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Dígito ${index + 1} de 6`}
            required
            pattern="[0-9]"
            maxLength={6}
            value={digit}
            autoFocus={index === 0}
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
            onKeyDown={(event) => key(event, index)}
            onChange={(event) => {
              if (!event.target.value) {
                const next = [...digits];
                next[index] = '';
                setDigits(next);
              } else write(event.target.value, index);
            }}
            onPaste={(event) => {
              event.preventDefault();
              write(event.clipboardData.getData('text'), index);
            }}
          />
        ))}
      </div>
      <input type="hidden" name="code" value={digits.join('')} />
    </fieldset>
  );
}

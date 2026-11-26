'use client';

export default function CreditsLink() {
  function openCredits() {
    const credits = document.getElementById('fontes');
    if (credits instanceof HTMLDetailsElement) {
      credits.open = true;
      credits.querySelector('summary')?.focus({ preventScroll: true });
    }
  }

  return (
    <a href="#fontes" aria-controls="fontes" onClick={openCredits}>
      FONTES E CRÉDITOS ↓
    </a>
  );
}

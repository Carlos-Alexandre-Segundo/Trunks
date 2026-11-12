'use client';
import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { portraitVisibility } from '../lib/portrait-motion';

export default function SpartanPortrait() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const figure = ref.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = figure.getBoundingClientRect();
      const header = document.querySelector('.header')?.getBoundingClientRect().height || 0;
      const visibility = reduced.matches ? 1 : portraitVisibility(rect.top, rect.bottom, window.innerHeight, header);
      figure.style.setProperty('--portrait-opacity', String(visibility));
      figure.style.setProperty('--portrait-offset', `${(1 - visibility) * 12}px`);
      figure.style.setProperty('--portrait-scale', String(0.98 + visibility * 0.02));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduced.addEventListener('change', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduced.removeEventListener('change', schedule);
    };
  }, []);
  return <figure className="spartan-portrait" ref={ref}><Image
    src="/assets/trunks-espartano.png"
    alt="Retrato de João Felipe Trunks com metade do rosto descoberta e metade protegida por um capacete espartano com crista vermelha"
    fill sizes="(max-width: 700px) 100vw, 44vw"
  /></figure>;
}

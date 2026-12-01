'use client';
import Image from 'next/image';
import ScrollEffectsControl from './scroll-effects-control';
import { useEffect, useRef } from 'react';
import { scrollMotionPreference } from '../lib/motion-preference';
import { portraitVisibility, helmetProgress } from '../lib/portrait-motion';

export default function SpartanPortrait() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const figure = ref.current!;
    const reduced = scrollMotionPreference();
    const section = figure.closest('section')!;
    const layers = figure.querySelector<HTMLElement>('.portrait-layers')!;
    const helmet = figure.querySelector<HTMLElement>('.portrait-helmet')!;
    let header = 0;
    let sticky = true;
    let active = false;
    let previous = '';
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = figure.getBoundingClientRect();
      const visibility = reduced.matches
        ? 1
        : portraitVisibility(rect.top, rect.bottom, window.innerHeight, header);
      const progress = reduced.matches
        ? 1
        : helmetProgress(
            sticky ? section.getBoundingClientRect().top : rect.top,
            window.innerHeight,
            header,
          );
      const state = `${visibility.toFixed(3)}:${progress.toFixed(3)}`;
      if (state === previous) return;
      previous = state;
      layers.style.opacity = visibility.toFixed(3);
      helmet.style.opacity = progress.toFixed(3);
    };
    const schedule = () => {
      if (active && !frame) frame = requestAnimationFrame(update);
    };
    const resize = () => {
      header = document.querySelector('.header')?.getBoundingClientRect().height || 0;
      sticky = getComputedStyle(figure).position === 'sticky';
      previous = '';
      schedule();
    };
    const listen = () => {
      window.removeEventListener('scroll', schedule);
      if (active && !reduced.matches)
        window.addEventListener('scroll', schedule, { passive: true });
      previous = '';
      schedule();
    };
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      if (!active) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      listen();
    });
    resize();
    observer.observe(figure);
    window.addEventListener('resize', resize);
    const stopPreference = reduced.subscribe(listen);
    const sizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    sizeObserver?.observe(figure);
    window.visualViewport?.addEventListener('resize', resize);
    window.addEventListener('pageshow', resize);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', resize);
      stopPreference();
      sizeObserver?.disconnect();
      window.visualViewport?.removeEventListener('resize', resize);
      window.removeEventListener('pageshow', resize);
    };
  }, []);
  return (
    <figure
      className="spartan-portrait"
      ref={ref}
      aria-label="João Felipe Trunks: o capacete espartano com crista vermelha surge sobre o rosto conforme a página rola"
    >
      <span className="portrait-layers" aria-hidden="true">
        <Image src="/assets/trunks-rosto.png" alt="" fill sizes="(max-width: 700px) 100vw, 44vw" />
        <Image
          className="portrait-helmet"
          src="/assets/trunks-espartano.png"
          alt=""
          fill
          sizes="(max-width: 700px) 100vw, 44vw"
        />
      </span>
      <ScrollEffectsControl />
    </figure>
  );
}

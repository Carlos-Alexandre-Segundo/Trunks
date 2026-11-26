'use client';

import { useEffect } from 'react';
import { universeFantasyOpacity } from '../lib/universe-motion';

export default function UniverseScroll() {
  useEffect(() => {
    const section = document.getElementById('universo');
    const stage = section?.querySelector<HTMLElement>('.universe-stage');
    const image = section?.querySelector<HTMLImageElement>('#universe-fantasy');
    if (!section || !stage || !image) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let active = false;
    let failed = image.complete && image.naturalWidth === 0;
    let offset = 0;
    let travel = 1;
    let previous = '';

    function update() {
      frame = 0;
      const opacity =
        reduced.matches || failed
          ? '0'
          : universeFantasyOpacity(section!.getBoundingClientRect().top - offset, travel).toFixed(
              3,
            );
      if (opacity !== previous) {
        image!.style.opacity = opacity;
        previous = opacity;
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function resize() {
      offset = Number.parseFloat(getComputedStyle(stage!).top) || 0;
      travel = Math.max(1, section!.offsetHeight - stage!.offsetHeight);
      schedule();
    }
    function scroll() {
      if (active && !reduced.matches && !failed) schedule();
    }
    function error() {
      failed = true;
      schedule();
    }
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      schedule();
    });
    const sizeObserver = new ResizeObserver(resize);
    observer.observe(section);
    sizeObserver.observe(section);
    sizeObserver.observe(stage);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', resize);
    reduced.addEventListener('change', schedule);
    image.addEventListener('error', error);
    resize();
    return () => {
      observer.disconnect();
      sizeObserver.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', schedule);
      image.removeEventListener('error', error);
    };
  }, []);
  return null;
}

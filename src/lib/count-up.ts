import { observeMotionPreference } from './motion-preference.ts';

export function countUpProgress(progress: number) {
  const clamped = Math.max(0, Math.min(1, progress));
  return 1 - Math.pow(1 - clamped, 3);
}

export function countUpValue(target: number, progress: number) {
  return Math.floor(target * countUpProgress(progress));
}

export function observeCountUp(root: HTMLElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const frames = new Map<Element, number>();
  const numbers = (group: Element) => [...group.querySelectorAll<HTMLElement>('[data-count-to]')];
  const render = (element: HTMLElement, progress: number) => {
    const value = countUpValue(Number(element.dataset.countTo), progress);
    const next = String(value).padStart(Number(element.dataset.countPad) || 1, '0');
    if (element.textContent !== next) element.textContent = next;
  };
  const bars = (group: Element) => [...group.querySelectorAll<HTMLElement>('[data-count-bar]')];
  const renderBars = (elements: HTMLElement[], progress: number) => {
    const transform = `scaleX(${countUpProgress(progress)})`;
    elements.forEach((element) => {
      element.style.transform = transform;
    });
  };
  const finish = () => {
    for (const frame of frames.values()) cancelAnimationFrame(frame);
    frames.clear();
    numbers(root).forEach((element) => render(element, 1));
    renderBars(bars(root), 1);
  };
  if (typeof IntersectionObserver === 'undefined' || reduced.matches) return finish;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const elements = numbers(entry.target);
        const fills = bars(entry.target);
        if (reduced.matches) {
          elements.forEach((element) => render(element, 1));
          renderBars(fills, 1);
          continue;
        }
        elements.forEach((element) => render(element, 0));
        renderBars(fills, 0);
        let start: number | undefined;
        const tick = (time: number) => {
          start ??= time;
          const progress = Math.min(1, (time - start) / 1800);
          elements.forEach((element) => render(element, progress));
          renderBars(fills, progress);
          if (progress < 1) frames.set(entry.target, requestAnimationFrame(tick));
          else frames.delete(entry.target);
        };
        frames.set(entry.target, requestAnimationFrame(tick));
      }
    },
    { threshold: 0.25 },
  );
  root.querySelectorAll('[data-count-group]').forEach((group) => observer.observe(group));
  const stopPreference = observeMotionPreference(reduced, () => {
    if (reduced.matches) {
      observer.disconnect();
      finish();
    }
  });
  return () => {
    observer.disconnect();
    stopPreference();
    finish();
  };
}

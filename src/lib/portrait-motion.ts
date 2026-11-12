export function portraitVisibility(top: number, bottom: number, viewport: number, header: number): number {
  const distance = Math.max(1, (viewport - header) * 0.35);
  const progress = Math.max(0, Math.min(1, (viewport - top) / distance, (bottom - header) / distance));
  return progress * progress * (3 - 2 * progress);
}

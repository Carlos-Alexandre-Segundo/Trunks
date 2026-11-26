export function portraitVisibility(
  top: number,
  bottom: number,
  viewport: number,
  header: number,
): number {
  const available = Math.max(1, viewport - header);
  const progress = Math.max(
    0,
    Math.min(
      1,
      (header + available * 0.6 - top) / Math.max(1, available * 0.6 - 80),
      (bottom - header) / (available * 0.35),
    ),
  );
  return progress * progress * (3 - 2 * progress);
}

export function helmetProgress(sectionTop: number, viewport: number, header: number): number {
  const available = Math.max(1, viewport - header);
  const progress = Math.max(
    0,
    Math.min(1, (header + available * 0.35 - sectionTop) / Math.max(1, available * 0.35 - 12)),
  );
  return progress * progress * (3 - 2 * progress);
}

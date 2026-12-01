export function transitionDuration(value: string): number {
  return Math.max(
    0,
    ...value.split(',').map((part) => {
      const time = Number.parseFloat(part);
      return Number.isFinite(time) ? time * (part.trim().endsWith('ms') ? 1 : 1000) : 0;
    }),
  );
}

export function universeFantasyOpacity(top: number, travel: number): number {
  const progress = Math.max(0, Math.min(1, -top / Math.max(1, travel)));
  const blend = Math.max(0, Math.min(1, (progress - 0.12) / 0.7));
  return 1 - blend * blend * (3 - 2 * blend);
}

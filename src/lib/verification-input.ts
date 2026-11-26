export function writeVerificationDigits(current: string[], value: string, index: number) {
  const input = value.replace(/[^0-9]/g, '').slice(0, 6);
  if (!input) return { digits: current, focus: index };
  const start = input.length === 6 ? 0 : index;
  const digits = [...current];
  for (let offset = 0; offset < input.length && start + offset < 6; offset++)
    digits[start + offset] = input[offset];
  return { digits, focus: Math.min(5, start + input.length) };
}

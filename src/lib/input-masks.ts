export const phoneDigits = (value: string) => value.replace(/\D/g, '').slice(0, 15);

export function cpfMask(value: string) {
  return value
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3}\.\d{3}\.\d{3})(\d)/, '$1-$2');
}

export function maskInput(
  input: Pick<HTMLInputElement, 'value' | 'selectionStart' | 'setSelectionRange'>,
  format: (value: string) => string,
) {
  const original = input.value;
  const cursor = input.selectionStart ?? original.length;
  const digitsBeforeCursor = original.slice(0, cursor).replace(/\D/g, '').length;
  input.value = format(original);
  let position = 0;
  let digits = 0;
  while (position < input.value.length && digits < digitsBeforeCursor) {
    if (/\d/.test(input.value[position])) digits++;
    position++;
  }
  input.setSelectionRange(position, position);
}

export const lessonWhatsappRecipient = '556993467434';

export function lessonBookingURL(input: {
  name: string;
  phone: string;
  modality: string;
  schedule: string;
}): string {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 100)
    throw new Error('Informe seu nome, com 2 a 100 caracteres.');
  if (!/^[\d\s()+.\-]+$/.test(input.phone)) throw new Error('Informe um telefone válido com DDD.');
  const digits = input.phone.replace(/\D/g, '');
  const national =
    digits.startsWith('55') && (digits.length === 12 || digits.length === 13)
      ? digits.slice(2)
      : digits;
  if (!/^[1-9]\d{9,10}$/.test(national)) throw new Error('Informe um telefone válido com DDD.');
  const message = [
    'Olá, João Felipe! Gostaria de agendar uma aula.',
    `Nome: ${name}`,
    `Telefone: +55${national}`,
    `Modalidade: ${input.modality}`,
    ...(input.schedule ? [`Horário de interesse: ${input.schedule}`] : []),
  ].join('\n');
  return `https://wa.me/${lessonWhatsappRecipient}?text=${encodeURIComponent(message)}`;
}

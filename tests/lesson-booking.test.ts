import assert from 'node:assert/strict';
import test from 'node:test';
import { lessonBookingURL, lessonWhatsappRecipient } from '../src/lib/lesson-booking.ts';
const input = {
  name: 'Ana Silva',
  phone: '(69) 99999-1234',
  modality: 'Muay thai',
  schedule: 'Quarta · 19:30',
};
test('agendamento usa o número informado e inclui nome, telefone, modalidade e horário na mensagem', () => {
  const url = new URL(lessonBookingURL(input));
  assert.equal(lessonWhatsappRecipient, '556993467434');
  assert.equal(url.origin, 'https://wa.me');
  assert.equal(url.pathname, '/556993467434');
  assert.equal(
    url.searchParams.get('text'),
    'Olá, João Felipe! Gostaria de agendar uma aula.\nNome: Ana Silva\nTelefone: +5569999991234\nModalidade: Muay thai\nHorário de interesse: Quarta · 19:30',
  );
});
test('telefone aceita DDD com oito ou nove dígitos e código do Brasil sem duplicar o 55', () => {
  for (const phone of ['(69) 9346-7434', '+55 69 9346-7434'])
    assert(
      new URL(lessonBookingURL({ ...input, phone })).searchParams
        .get('text')
        ?.includes('Telefone: +556993467434'),
    );
  assert(
    new URL(lessonBookingURL({ ...input, phone: '+55 69 99999-1234' })).searchParams
      .get('text')
      ?.includes('Telefone: +5569999991234'),
  );
});
test('nome e telefone inválidos são rejeitados antes de abrir o WhatsApp', () => {
  for (const name of ['', 'a', 'x'.repeat(101)])
    assert.throws(() => lessonBookingURL({ ...input, name }));
  for (const phone of ['', '123', 'abc9999991234', '0000000000', '123456789012345'])
    assert.throws(() => lessonBookingURL({ ...input, phone }));
});
test('mensagem codifica caracteres e preserva Personal e intervalo escolhidos', () => {
  const url = new URL(
    lessonBookingURL({
      ...input,
      name: '  João   D’Ávila & Cia  ',
      modality: 'Boxe',
      schedule: 'Terça · 08:00 às 09:00 · Personal',
    }),
  );
  assert(url.searchParams.get('text')?.includes('Nome: João D’Ávila & Cia'));
  assert(url.searchParams.get('text')?.includes('Terça · 08:00 às 09:00 · Personal'));
  assert.equal([...url.searchParams.keys()].length, 1);
});

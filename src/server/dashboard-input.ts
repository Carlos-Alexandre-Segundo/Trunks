export function planData(input: Record<string, unknown>) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const price = typeof input.price === 'string' ? input.price.trim() : '';
  const timesPerWeek = String(input.timesPerWeek ?? '');
  if (!name || name.length > 50) throw new Error('Informe o nome do plano (até 50 caracteres).');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(price) || Number(price) <= 0)
    throw new Error('Informe um valor mensal positivo com até duas casas decimais.');
  if (!/^[1-7]$/.test(timesPerWeek)) throw new Error('Informe de 1 a 7 aulas por semana.');
  return { name, price, timesPerWeek };
}

export function studentStatusData(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Alteração inválida.');
  const { id, active } = input as Record<string, unknown>;
  if (typeof id !== 'string' || !/^db-user-[1-9]\d*$/.test(id) || typeof active !== 'boolean')
    throw new Error('Informe o aluno e a situação desejada.');
  const userId = Number(id.slice(8));
  if (!Number.isSafeInteger(userId) || userId > 2147483647) throw new Error('Aluno inválido.');
  return { id: userId, status: active ? 'ATIVO' : 'INATIVO' };
}

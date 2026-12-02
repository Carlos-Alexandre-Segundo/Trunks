export function planData(input: Record<string, unknown>) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const price = typeof input.price === 'string' ? input.price.trim() : '';
  const timesPerWeek = String(input.timesPerWeek ?? '');
  if (!name || name.length > 50) throw new Error('Informe o nome do plano (até 50 caracteres).');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(price) || Number(price) <= 0)
    throw new Error('Informe um valor mensal positivo com até duas casas decimais.');
  if (!/^[1-7]$/.test(timesPerWeek)) throw new Error('Informe de 1 a 7 aulas por semana.');
  const modality = typeof input.modality === 'string' ? input.modality.trim() : '';
  if (!modality || modality.length > 20) throw new Error('Escolha uma modalidade válida.');
  return { name, price, timesPerWeek, modality };
}

export function studentId(value: unknown) {
  if (typeof value !== 'string' || !/^db-user-[1-9]\d*$/.test(value))
    throw new Error('Aluno inválido.');
  const id = Number(value.slice(8));
  if (!Number.isSafeInteger(id) || id > 2147483647) throw new Error('Aluno inválido.');
  return id;
}

export function studentStatusData(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Alteração inválida.');
  const { id, active } = input as Record<string, unknown>;
  if (typeof active !== 'boolean') throw new Error('Informe a situação desejada.');
  return { id: studentId(id), status: active ? 'ATIVO' : 'INATIVO' };
}

export function planEditData(input: Record<string, unknown>, roleName: string | undefined) {
  if (roleName !== 'ADMIN')
    throw Object.assign(new Error('Somente administradores podem editar planos.'), { status: 403 });
  if (typeof input.id !== 'string' || !/^db-plan-[1-9]\d*$/.test(input.id))
    throw new Error('Plano inválido.');
  const id = Number(input.id.slice(8));
  if (!Number.isSafeInteger(id) || id > 2147483647) throw new Error('Plano inválido.');
  return { id, data: planData(input) };
}

export function planStatusData(input: Record<string, unknown>, roleName: string | undefined) {
  if (roleName !== 'ADMIN')
    throw Object.assign(new Error('Somente administradores podem alterar planos.'), {
      status: 403,
    });
  if (typeof input.id !== 'string' || !/^db-plan-[1-9]\d*$/.test(input.id))
    throw new Error('Plano inválido.');
  const id = Number(input.id.slice(8));
  if (!Number.isSafeInteger(id) || id > 2147483647 || typeof input.active !== 'boolean')
    throw new Error('Situação do plano inválida.');
  return { id, active: input.active };
}

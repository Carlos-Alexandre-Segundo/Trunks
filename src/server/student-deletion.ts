import { allowedRegistrationOrigin } from './registration.ts';
import { studentId } from './dashboard-input.ts';

export function studentDeletionHandler(
  store: {
    remove: (id: number) => Promise<number>;
    exists: (id: number) => Promise<boolean>;
  },
  authorized: () => Promise<unknown>,
) {
  const reply = (body: unknown, status: number) =>
    Response.json(body, {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  const linked = () =>
    reply(
      {
        error:
          'Este aluno possui matrículas ou mensalidades vinculadas. Inative-o para preservar o histórico.',
      },
      409,
    );
  return async function DELETE(request: Request) {
    try {
      if (!allowedRegistrationOrigin(request) || !(await authorized()))
        return reply({ error: 'Acesso não autorizado.' }, 403);
      if (!request.headers.get('content-type')?.includes('application/json'))
        return reply({ error: 'Envie os dados em JSON.' }, 415);
      const raw = await request.text();
      if (raw.length > 1000) return reply({ error: 'Requisição muito extensa.' }, 413);
      let id: number;
      try {
        const input: unknown = JSON.parse(raw);
        if (!input || typeof input !== 'object' || Array.isArray(input))
          throw new Error('Cadastro inválido.');
        id = studentId((input as Record<string, unknown>).id);
      } catch {
        return reply({ error: 'Aluno inválido.' }, 400);
      }
      if (await store.remove(id)) return reply({ deleted: true }, 200);
      return (await store.exists(id)) ? linked() : reply({ error: 'Aluno não encontrado.' }, 404);
    } catch (error) {
      if ((error as { code?: string }).code === 'P2003') return linked();
      return reply({ error: 'Não foi possível excluir o aluno. Tente novamente.' }, 503);
    }
  };
}

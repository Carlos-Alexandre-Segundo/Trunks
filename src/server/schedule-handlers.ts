import { allowedRegistrationOrigin } from './registration.ts';
import { scheduleData, scheduleId, type ScheduleInput } from './schedule-input.ts';
import type { ScheduleRecord } from '../lib/training-schedules.ts';
interface Store {
  list: () => Promise<{ schedules: ScheduleRecord[]; modalities: { id: number; name: string }[] }>;
  save: (data: ScheduleInput, id: number | null) => Promise<number | null>;
}
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
function failure(error: unknown) {
  const value = error as { code?: string; status?: number; message?: string };
  if (value.code === 'P2002')
    return reply(
      {
        error:
          'Já existe um horário neste dia, modalidade e tipo de aula. Edite ou reative o cadastro existente.',
      },
      409,
    );
  if (value.code === 'P2003')
    return reply({ error: 'A modalidade não está mais disponível.' }, 400);
  if (value.status === 400) return reply({ error: value.message }, 400);
  return reply({ error: 'Não foi possível acessar os horários. Tente novamente.' }, 503);
}
export function scheduleHandlers(store: Store, authorized: () => Promise<boolean>) {
  async function GET() {
    try {
      if (!(await authorized())) return reply({ error: 'Acesso não autorizado.' }, 403);
      return reply(await store.list());
    } catch (error) {
      return failure(error);
    }
  }
  async function save(request: Request) {
    try {
      if (!allowedRegistrationOrigin(request) || !(await authorized()))
        return reply({ error: 'Acesso não autorizado.' }, 403);
      if (!request.headers.get('content-type')?.includes('application/json'))
        return reply({ error: 'Envie os dados em JSON.' }, 415);
      const raw = await request.text();
      if (raw.length > 4000) return reply({ error: 'Requisição muito extensa.' }, 413);
      let input: unknown;
      try {
        input = JSON.parse(raw);
      } catch {
        return reply({ error: 'Dados inválidos.' }, 400);
      }
      const data = scheduleData(input);
      const id =
        request.method === 'PATCH' ? scheduleId((input as Record<string, unknown>).id) : null;
      const saved = await store.save(data, id);
      return saved === null
        ? reply({ error: 'Horário não encontrado.' }, 404)
        : reply({ saved: true, id: saved }, id === null ? 201 : 200);
    } catch (error) {
      return failure(error);
    }
  }
  return { GET, POST: save, PATCH: save };
}

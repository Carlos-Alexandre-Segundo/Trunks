import { studentDeletionHandler } from '@/server/student-deletion';
import { currentAccount } from '@/server/current-account';
import { prisma } from '@/server/prisma';
import { registrationData, allowedRegistrationOrigin } from '@/server/registration';
import {
  planData,
  planEditData,
  planStatusData,
  studentStatusData,
} from '@/server/dashboard-input';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
async function authorized() {
  const account = await currentAccount();
  return account && ['ADMIN', 'PROFESSOR'].includes(account.roleName);
}
const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
async function planDatabaseData(input: ReturnType<typeof planData>) {
  const { modality: name, ...data } = input;
  const modality = await prisma().modality.findUnique({ where: { name } });
  if (!modality)
    throw Object.assign(new Error('Escolha uma modalidade cadastrada.'), { status: 400 });
  return { ...data, modalityName: modality.name };
}
export async function GET() {
  try {
    if (!(await authorized())) return reply({ error: 'Acesso não autorizado.' }, 403);
    const [students, plans, modalities] = await Promise.all([
      prisma().user.findMany({
        where: { roleName: { in: ['ALUNO', 'ADMIN', 'PROFESSOR'] } },
        select: { id: true, name: true, email: true, contact: true, status: true, roleName: true },
        orderBy: { name: 'asc' },
      }),
      prisma().plan.findMany({
        select: {
          id: true,
          name: true,
          price: true,
          modality: { select: { name: true } },
          timesPerWeek: true,
          active: true,
        },
        orderBy: { name: 'asc' },
      }),
      prisma().modality.findMany({ orderBy: { name: 'asc' } }),
    ]);
    return reply({
      modalities,
      students: students.map(({ id, status, ...student }) => ({
        ...student,
        id: `db-user-${id}`,
        active: status === 'ATIVO',
      })),
      plans: plans.map(({ id, price, timesPerWeek, ...plan }) => ({
        ...plan,
        id: `db-plan-${id}`,
        price: Math.round(Number(price.toFixed(2)) * 100),
        frequency: `${timesPerWeek} aulas por semana`,
        modality: plan.modality?.name || '',
      })),
    });
  } catch {
    return reply({ error: 'Não foi possível consultar o banco de dados. Tente novamente.' }, 503);
  }
}
export async function POST(request: Request) {
  try {
    if (!allowedRegistrationOrigin(request) || !(await authorized()))
      return reply({ error: 'Acesso não autorizado.' }, 403);
    if (!request.headers.get('content-type')?.includes('application/json'))
      return reply({ error: 'Envie os dados em JSON.' }, 415);
    const raw = await request.text();
    if (raw.length > 12000) return reply({ error: 'Cadastro muito extenso.' }, 413);
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      return reply({ error: 'Cadastro inválido.' }, 400);
    }
    if (!input || typeof input !== 'object' || Array.isArray(input))
      return reply({ error: 'Cadastro inválido.' }, 400);
    let data;
    try {
      data =
        input.kind === 'student'
          ? registrationData(input)
          : input.kind === 'plan'
            ? planData(input)
            : null;
    } catch (error) {
      return reply({ error: error instanceof Error ? error.message : 'Cadastro inválido.' }, 400);
    }
    if (!data) return reply({ error: 'Tipo de cadastro inválido.' }, 400);
    if ('cpf' in data) await prisma().user.create({ data, select: { id: true } });
    else await prisma().plan.create({ data: await planDatabaseData(data), select: { id: true } });
    return reply({ saved: true }, 201);
  } catch (error) {
    if ((error as { status?: number }).status === 400)
      return reply({ error: (error as Error).message }, 400);
    if ((error as { code?: string }).code === 'P2002')
      return reply({ error: 'CPF ou e-mail já cadastrado.' }, 409);
    return reply({ error: 'Não foi possível salvar no banco de dados. Tente novamente.' }, 503);
  }
}

export async function PATCH(request: Request) {
  try {
    if (!allowedRegistrationOrigin(request) || !(await authorized()))
      return reply({ error: 'Acesso não autorizado.' }, 403);
    if (!request.headers.get('content-type')?.includes('application/json'))
      return reply({ error: 'Envie os dados em JSON.' }, 415);
    const raw = await request.text();
    if (raw.length > 1000) return reply({ error: 'Requisição muito extensa.' }, 413);
    let data;
    try {
      const input = JSON.parse(raw);
      if (input?.kind === 'plan-status') {
        const account = await currentAccount();
        const change = planStatusData(input, account?.roleName);
        const updated = await prisma().plan.updateMany({
          where: { id: change.id },
          data: { active: change.active },
        });
        return updated.count
          ? reply({ saved: true, active: change.active })
          : reply({ error: 'Plano não encontrado.' }, 404);
      }
      if (input?.kind === 'plan' || input?.kind === 'plan-modality') {
        const account = await currentAccount();
        const edit = planEditData(input, account?.roleName);
        const updated = await prisma().plan.updateMany({
          where: { id: edit.id },
          data: await planDatabaseData(edit.data),
        });
        return updated.count
          ? reply({ saved: true })
          : reply({ error: 'Plano não encontrado.' }, 404);
      }
      data = studentStatusData(input);
    } catch (error) {
      return reply(
        { error: error instanceof SyntaxError ? 'Alteração inválida.' : (error as Error).message },
        (error as { status?: number }).status || 400,
      );
    }
    const result = await prisma().user.updateMany({
      where: { id: data.id, roleName: 'ALUNO' },
      data: { status: data.status, authCode: null, authCodeCreatedAt: null },
    });
    if (!result.count) return reply({ error: 'Aluno não encontrado.' }, 404);
    return reply({ saved: true, active: data.status === 'ATIVO' });
  } catch {
    return reply({ error: 'Não foi possível alterar a situação do aluno. Tente novamente.' }, 503);
  }
}

export const DELETE = studentDeletionHandler(
  {
    async remove(id) {
      const result = await prisma().user.deleteMany({
        where: { id, roleName: 'ALUNO', userPlans: { none: {} } },
      });
      return result.count;
    },
    async exists(id) {
      return !!(await prisma().user.findFirst({
        where: { id, roleName: 'ALUNO' },
        select: { id: true },
      }));
    },
  },
  authorized,
);

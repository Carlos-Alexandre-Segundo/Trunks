import { firstBillingDate, type EnrollmentChoice } from '../lib/billing';
import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { reserveCodeWhere, consumeCodeWhere } from './account-code-conditions';
import type { AccountRepository } from './account-service';

const select = {
  id: true,
  name: true,
  email: true,
  password: true,
  status: true,
  roleName: true,
  authCode: true,
  authCodeCreatedAt: true,
} as const;
async function enroll(tx: Prisma.TransactionClient, userId: number, choice: EnrollmentChoice) {
  const plan = await tx.plan.findFirst({
    where: { id: choice.planId, modality: { name: choice.modality }, active: true },
  });
  if (!plan)
    throw Object.assign(new Error('O plano não está disponível para essa modalidade.'), {
      status: 400,
    });
  const status = await tx.paymentStatus.findUnique({ where: { name: 'PENDENTE' } });
  if (!status) throw new Error('Situação de pagamento não configurada.');
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Manaus',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const existing = await tx.userPlan.findFirst({ where: { userId }, orderBy: { id: 'asc' } });
  const data = {
    planId: plan.id,
    statusId: status.id,
    billingDay: choice.billingDay,
    startDate: new Date(today),
    dueDate: new Date(firstBillingDate(today, choice.billingDay)),
  };
  if (!existing) await tx.userPlan.create({ data: { userId, ...data } });
  else if (!existing.paidAt && existing.statusId === status.id)
    await tx.userPlan.update({ where: { id: existing.id }, data });
}
export const accountRepository: AccountRepository = {
  findByEmail: (email) => prisma().user.findUnique({ where: { email }, select }),
  findById: (id) => prisma().user.findUnique({ where: { id }, select }),
  create: (student, choice) =>
    prisma().$transaction(async (tx) => {
      const user = await tx.user.create({ data: student, select });
      if (choice) await enroll(tx, user.id, choice);
      return user;
    }),
  async choosePlan(id, choice) {
    await prisma().$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({ where: { id }, select });
        if (!user || !user.password.startsWith('!pending:') || user.roleName !== 'ALUNO')
          throw Object.assign(new Error('Cadastro já confirmado.'), { status: 409 });
        await enroll(tx, id, choice);
      },
      { isolationLevel: 'Serializable' },
    );
  },
  async setCode(user, digest, createdAt) {
    const result = await prisma().user.updateMany({
      where: reserveCodeWhere(user, createdAt),
      data: { authCode: digest, authCodeCreatedAt: createdAt },
    });
    return result.count === 1;
  },
  async consumeCode(user) {
    if (!user.authCode || !user.authCodeCreatedAt) return false;
    const result = await prisma().user.updateMany({
      where: consumeCodeWhere(user),
      data: { authCode: null },
    });
    return result.count === 1;
  },
  async clearCode(id, digest) {
    await prisma().user.updateMany({ where: { id, authCode: digest }, data: { authCode: null } });
  },
  async activate(id, pendingPassword, passwordHash, expectedStatus) {
    const result = await prisma().user.updateMany({
      where: { id, password: pendingPassword, status: expectedStatus, roleName: 'ALUNO' },
      data: { password: passwordHash, status: 'ATIVO', authCode: null, authCodeCreatedAt: null },
    });
    return result.count === 1;
  },
};

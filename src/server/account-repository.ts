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
export const accountRepository: AccountRepository = {
  findByEmail: (email) => prisma().user.findUnique({ where: { email }, select }),
  findById: (id) => prisma().user.findUnique({ where: { id }, select }),
  create: (student) => prisma().user.create({ data: student, select }),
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

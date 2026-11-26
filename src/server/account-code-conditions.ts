import type { Account } from './account-service.ts';
import { CODE_RESEND_SECONDS } from '../lib/verification.ts';

export function reserveCodeWhere(user: Account, createdAt: Date) {
  return {
    id: user.id,
    password: user.password,
    status: user.status,
    authCode: user.authCode,
    OR: [
      { authCodeCreatedAt: null },
      { authCodeCreatedAt: { lte: new Date(createdAt.getTime() - CODE_RESEND_SECONDS * 1000) } },
    ],
  };
}

export function consumeCodeWhere(user: Account) {
  const time = user.authCodeCreatedAt!.getTime();
  return {
    id: user.id,
    password: user.password,
    status: user.status,
    authCode: user.authCode,
    // SQL DATETIME usa passos de 1/300 s; o Date do JavaScript arredonda para milissegundos.
    authCodeCreatedAt: { gte: new Date(time - 2), lt: new Date(time + 2) },
  };
}

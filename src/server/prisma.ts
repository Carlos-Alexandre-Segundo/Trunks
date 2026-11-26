import { PrismaClient } from '@prisma/client';

const shared = globalThis as typeof globalThis & { trunksPrisma?: PrismaClient };
export function prisma() {
  return (shared.trunksPrisma ??= new PrismaClient());
}

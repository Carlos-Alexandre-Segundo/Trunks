import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { prisma } from './prisma.ts';

type Row = Record<string, string | number | null>;
let initialized: Promise<void> | undefined;
async function initialize() {
  initialized ??= (async () => {
    const statements = readFileSync(resolve('src/server/schema.sql'), 'utf8')
      .split('--> statement-breakpoint')
      .map((sql) => sql.trim())
      .filter(Boolean);
    for (const statement of statements) await prisma().$executeRawUnsafe(statement);
  })().catch((error) => {
    initialized = undefined;
    throw error;
  });
  await initialized;
}
export const DB = {
  prepare(sql: string) {
    let index = 0;
    const query = sql.replace(/\?/g, () => `@P${++index}`);
    let args: (string | number | null)[] = [];
    async function rows<T extends object = Row>() {
      await initialize();
      return prisma().$queryRawUnsafe<T[]>(query, ...args);
    }
    return {
      bind(...values: (string | number | null)[]) {
        args = values;
        return this;
      },
      async all() {
        return { results: await rows() };
      },
      async first<T extends object = Row>() {
        return (await rows<T>())[0] || null;
      },
      async run() {
        await initialize();
        return prisma().$executeRawUnsafe(query, ...args);
      },
    };
  },
};

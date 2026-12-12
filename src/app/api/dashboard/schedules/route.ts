import { currentAccount } from '@/server/current-account';
import { prisma } from '@/server/prisma';
import { listSchedules, saveSchedule } from '@/server/schedule-repository';
import { scheduleHandlers } from '@/server/schedule-handlers';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const handlers = scheduleHandlers(
  {
    async list() {
      const [schedules, modalities] = await Promise.all([
        listSchedules(true),
        prisma().modality.findMany({ orderBy: { name: 'asc' } }),
      ]);
      return { schedules, modalities };
    },
    save: saveSchedule,
  },
  async () => {
    const account = await currentAccount();
    return !!account && ['ADMIN', 'PROFESSOR'].includes(account.roleName);
  },
);
export const GET = handlers.GET;
export const POST = handlers.POST;
export const PATCH = handlers.PATCH;

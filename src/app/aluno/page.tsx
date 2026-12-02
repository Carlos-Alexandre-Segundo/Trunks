import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentAccount } from '@/server/current-account';
import { prisma } from '@/server/prisma';
import StudentOverview from '@/components/student-overview';
import './student.css';

export const metadata: Metadata = {
  title: 'Minha conta — Trunks',
  robots: { index: false, follow: false },
};
export default async function StudentPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (account.roleName !== 'ALUNO') redirect('/dashboard');
  const plans = await prisma().userPlan.findMany({
    where: { userId: account.id },
    select: {
      id: true,
      dueDate: true,
      billingDay: true,
      paidAt: true,
      plan: {
        select: {
          name: true,
          price: true,
          timesPerWeek: true,
          modality: { select: { name: true } },
        },
      },
      status: { select: { name: true } },
    },
    orderBy: { dueDate: 'desc' },
  });
  return (
    <StudentOverview
      name={account.name}
      plans={plans.map((item) => ({
        id: item.id,
        name: item.plan.name,
        modality: item.plan.modality?.name || null,
        price: item.plan.price.toFixed(2),
        timesPerWeek: item.plan.timesPerWeek,
        billingDay: item.billingDay,
        dueDate: item.dueDate.toISOString(),
        paidAt: item.paidAt?.toISOString() || null,
        status: item.status.name,
      }))}
    />
  );
}

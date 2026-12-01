import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { currentAccount } from '@/server/current-account';
import { prisma } from '@/server/prisma';
import AccountLogout from '@/components/account-logout';
import '../cadastro/registration.css';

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
      plan: { select: { name: true, price: true, timesPerWeek: true } },
      status: { select: { name: true } },
    },
    orderBy: { dueDate: 'desc' },
  });
  return (
    <main className="registration-page">
      <Link href="/" className="registration-brand">
        TRUNKS.
      </Link>
      <section aria-labelledby="student-title">
        <p className="registration-label">ÁREA DO ALUNO</p>
        <h1 id="student-title">Olá, {account.name}.</h1>
        <p>Seu e-mail foi verificado e sua conta está ativa.</p>
        <h2>Meus planos</h2>
        {plans.length ? (
          <ul className="student-plans">
            {plans.map((item) => (
              <li key={item.id}>
                <strong>{item.plan.name}</strong>
                <p>
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    Number(item.plan.price),
                  )}{' '}
                  / mês
                </p>
                <p>Vencimento mensal: {item.billingDay ? `dia ${item.billingDay}` : 'a definir'}</p>
                <p>Situação: {item.status.name}</p>
                <p>Vencimento: {item.dueDate.toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            Você ainda não possui um plano vinculado. Consulte o professor para combinar sua
            matrícula e seus horários.
          </p>
        )}
        <p className="data-note">
          Pagamentos online e alterações de plano ainda não estão disponíveis nesta etapa.
        </p>
        <AccountLogout />
        <p>
          <Link href="/">← Voltar ao site</Link>
        </p>
      </section>
    </main>
  );
}

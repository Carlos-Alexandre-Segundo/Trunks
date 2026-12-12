import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentAccount } from '@/server/current-account';
import ProfessorDashboard from '@/components/professor-dashboard';
import './dashboard.css';
import './dashboard-refinement.css';

export const metadata: Metadata = {
  title: 'Dashboard do professor — Trunks',
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const account = await currentAccount();
  if (!account) redirect('/login');
  if (!['PROFESSOR', 'ADMIN'].includes(account.roleName)) redirect('/aluno');
  return <ProfessorDashboard accountName={account.name} roleName={account.roleName} />;
}

import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import AccountLogin from '@/components/account-login';
import { currentAccount } from '@/server/current-account';
import '../cadastro/registration.css';

export const metadata: Metadata = {
  title: 'Login — Trunks',
  robots: { index: false, follow: false },
};
export default async function LoginPage() {
  const account = await currentAccount();
  if (account) redirect(account.roleName === 'ALUNO' ? '/aluno' : '/dashboard');
  return (
    <main className="registration-page">
      <Link className="registration-brand" href="/">
        TRUNKS.
      </Link>
      <section aria-labelledby="login-title">
        <p className="registration-label">CT SPARTA / ACESSO</p>
        <h1 id="login-title">Entre na sua conta.</h1>
        <AccountLogin />
        <Link href="/">← Voltar ao site</Link>
      </section>
    </main>
  );
}

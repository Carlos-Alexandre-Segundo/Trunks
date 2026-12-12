import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import BrandLogo from '@/components/brand-logo';
import AccountLogin from '@/components/account-login';
import { currentAccount } from '@/server/current-account';
import '../cadastro/registration.css';
import './login.css';

export const metadata: Metadata = {
  title: 'Login — Trunks',
  robots: { index: false, follow: false },
};
export default async function LoginPage() {
  const account = await currentAccount();
  if (account) redirect(account.roleName === 'ALUNO' ? '/aluno' : '/dashboard');
  return (
    <main className="registration-page login-page">
      <div className="login-shell">
        <Link className="login-brand" href="/" aria-label="CT Sparta — voltar ao site">
          <BrandLogo size={96} preload />
          <span>CT SPARTA · PORTO VELHO</span>
        </Link>
        <section className="login-card" aria-labelledby="login-title">
          <header className="login-heading">
            <p className="login-eyebrow">SUA CONTA</p>
            <h1 id="login-title">Bem-vindo de volta.</h1>
            <p>Entre para acessar sua conta na academia.</p>
          </header>
          <AccountLogin />
        </section>
        <Link className="login-back" href="/">
          <span aria-hidden="true">←</span> Voltar ao site
        </Link>
        <p className="login-footer">CT Sparta Nenem Team / Trunks</p>
      </div>
    </main>
  );
}

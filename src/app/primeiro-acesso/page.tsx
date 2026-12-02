import Link from 'next/link';
import BrandLogo from '@/components/brand-logo';
import type { Metadata } from 'next';
import RegistrationForm from '@/components/registration-form';
import '../cadastro/registration.css';

export const metadata: Metadata = {
  title: 'Primeiro acesso — Trunks',
  robots: { index: false, follow: false },
};
export default function FirstAccessPage() {
  return (
    <main className="registration-page">
      <Link href="/" className="registration-brand" aria-label="CT Sparta — voltar ao site">
        <BrandLogo size={80} preload />
      </Link>
      <section aria-labelledby="access-title">
        <p className="registration-label">CT SPARTA / PRIMEIRO ACESSO</p>
        <h1 id="access-title">Confirme seu e-mail.</h1>
        <p>Já fez seu cadastro? Receba um código para verificar o e-mail e definir sua senha.</p>
        <RegistrationForm firstAccess />
        <Link href="/">← Voltar ao site</Link>
      </section>
    </main>
  );
}

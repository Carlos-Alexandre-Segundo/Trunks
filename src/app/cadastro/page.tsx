import Link from 'next/link';
import BrandLogo from '@/components/brand-logo';
import type { Metadata } from 'next';
import RegistrationForm from '@/components/registration-form';
import './registration.css';

export const metadata: Metadata = {
  title: 'Cadastro de aluno — Trunks',
  robots: { index: false, follow: false },
};
export default function RegistrationPage() {
  return (
    <main className="registration-page">
      <Link href="/" className="registration-brand" aria-label="CT Sparta — voltar ao site">
        <BrandLogo size={80} preload />
      </Link>
      <section aria-labelledby="registration-title">
        <p className="registration-label">CT SPARTA / ALUNOS</p>
        <h1 id="registration-title">Seu primeiro passo no treino.</h1>
        <p>Preencha seus dados para criar seu cadastro na academia.</p>
        <RegistrationForm />
        <Link href="/">← Voltar ao site</Link>
      </section>
    </main>
  );
}

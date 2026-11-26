'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../lib/client-api';

export default function AccountLogin() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const fields = new FormData(event.currentTarget);
    setSending(true);
    setError('');
    try {
      const result = await api<{ redirect: string }>('/api/account/login', {
        method: 'POST',
        body: JSON.stringify({ email: fields.get('email'), password: fields.get('password') }),
      });
      router.replace(result.redirect);
      router.refresh();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSending(false);
    }
  }
  return (
    <>
      <form method="post" action="/api/account/login" onSubmit={submit} aria-busy={sending}>
        <fieldset disabled={sending}>
          <label>
            E-mail
            <input name="email" type="email" required maxLength={150} autoComplete="username" />
          </label>
          <label>
            Senha
            <input
              name="password"
              type="password"
              required
              maxLength={128}
              autoComplete="current-password"
            />
          </label>
          <p className="form-status" role="alert">
            {error}
          </p>
          <button className="button red" type="submit">
            {sending ? 'ENTRANDO…' : 'ENTRAR ↗'}
          </button>
        </fieldset>
      </form>
      <p>
        <Link href="/primeiro-acesso">Primeiro acesso? Verifique seu e-mail →</Link>
      </p>
      <p>
        <Link href="/cadastro">Ainda não tenho cadastro →</Link>
      </p>
    </>
  );
}

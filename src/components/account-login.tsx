'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../lib/client-api';

export default function AccountLogin() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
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
      <form
        className="login-form"
        method="post"
        action="/api/account/login"
        onSubmit={submit}
        aria-busy={sending}
      >
        <fieldset disabled={sending}>
          <label htmlFor="login-email">E-mail</label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            maxLength={150}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="voce@exemplo.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'login-error' : undefined}
          />
          <label htmlFor="login-password">Senha</label>
          <div className="login-password">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              maxLength={128}
              autoComplete="current-password"
              placeholder="Sua senha"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'login-error' : undefined}
            />
            <button
              type="button"
              className="login-password-toggle"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              aria-pressed={showPassword}
              aria-controls="login-password"
              onClick={() => setShowPassword((value) => !value)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="m3 3 18 18" />}
              </svg>
            </button>
          </div>
          {error && (
            <p id="login-error" className="login-error" role="alert">
              {error}
            </p>
          )}
          <button className="button login-submit" type="submit">
            <span>{sending ? 'Entrando…' : 'Entrar na conta'}</span>
            <span className={sending ? 'login-spinner' : 'login-submit-arrow'} aria-hidden="true">
              {sending ? '' : '↗'}
            </span>
          </button>
        </fieldset>
      </form>
      <div className="login-access-links">
        <Link className="login-first-access" href="/primeiro-acesso">
          <span>
            <strong>É seu primeiro acesso?</strong>
            <small>Verifique seu e-mail e crie sua senha.</small>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
        <p>
          Ainda não tem cadastro? <Link href="/cadastro">Criar conta</Link>
        </p>
      </div>
    </>
  );
}

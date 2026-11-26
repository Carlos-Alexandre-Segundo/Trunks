'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../lib/client-api';

export default function AccountLogout() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  async function logout() {
    if (sending) return;
    setSending(true);
    setError('');
    try {
      await api('/api/account/logout', { method: 'POST', body: '{}' });
      router.replace('/login');
      router.refresh();
    } catch {
      setError('Não foi possível sair. Tente novamente.');
    } finally {
      setSending(false);
    }
  }
  return (
    <>
      <button type="button" className="account-logout" onClick={logout} disabled={sending}>
        {sending ? 'Saindo…' : 'Sair da conta'}
      </button>
      <span role="alert">{error}</span>
    </>
  );
}

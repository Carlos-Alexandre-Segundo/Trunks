'use client';

import { cpfMask, phoneDigits, maskInput } from '../lib/input-masks';
import Link from 'next/link';
import VerificationCodeInput from './verification-code-input';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '../lib/client-api';
import { CODE_RESEND_SECONDS } from '../lib/verification';

interface CodeResponse {
  message?: string;
  retryAfter?: number;
}

type Step = 'register' | 'email' | 'code' | 'password';
export default function RegistrationForm({
  firstAccess = false,
  initialModality = '',
}: {
  firstAccess?: boolean;
  initialModality?: string;
}) {
  const router = useRouter();
  const [trainingModalities, setTrainingModalities] = useState<string[]>([]);
  const [modality, setModality] = useState(initialModality);
  const [plans, setPlans] = useState<
    { id: number; name: string; modality: string | null; price: string }[]
  >([]);
  const [planError, setPlanError] = useState('');
  const [loadingPlans, setLoadingPlans] = useState(!firstAccess);
  useEffect(() => {
    if (firstAccess) return;
    let active = true;
    api<{ plans: typeof plans; modalities: { id: number; name: string }[] }>('/api/training-plans')
      .then((result) => {
        if (active) {
          setPlans(result.plans);
          setTrainingModalities(result.modalities.map((item) => item.name));
        }
      })
      .catch((failure) => {
        if (active) setPlanError(errorMessage(failure));
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, [firstAccess]);
  const [step, setStep] = useState<Step>(firstAccess ? 'email' : 'register');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [remaining, setRemaining] = useState(0);

  function cooldown(seconds = CODE_RESEND_SECONDS) {
    setRemaining(seconds);
    setResendAt(Date.now() + seconds * 1000);
  }
  useEffect(() => {
    if (!resendAt) return;
    const update = () => {
      const wait = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setRemaining(wait);
      if (!wait) clearInterval(timer);
    };
    const timer = setInterval(update, 1000);
    update();
    return () => clearInterval(timer);
  }, [resendAt]);
  function handleFailure(failure: unknown) {
    if (failure instanceof ApiError && failure.retryAfter) {
      cooldown(failure.retryAfter);
      setError(failure.status === 429 ? '' : errorMessage(failure));
    } else setError(errorMessage(failure));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || ((step === 'email' || step === 'register') && remaining > 0)) return;
    const fields = new FormData(event.currentTarget);
    setSending(true);
    setError('');
    setNotice('');
    try {
      if (step === 'register') {
        const address = String(fields.get('email') || '')
          .trim()
          .toLowerCase();
        const result = await api<CodeResponse>('/api/register', {
          method: 'POST',
          body: JSON.stringify({
            modality: fields.get('modality'),
            planId: fields.get('planId'),
            billingDay: fields.get('billingDay'),
            name: fields.get('name'),
            cpf: fields.get('cpf'),
            email: address,
            contact: fields.get('contact'),
            consent: fields.get('consent') === 'on',
          }),
        });
        cooldown(result.retryAfter);
        setEmail(address);
        setStep('code');
        setNotice('Enviamos um código para seu e-mail. Confira também a pasta de spam.');
      } else if (step === 'email') {
        const address = String(fields.get('email') || '')
          .trim()
          .toLowerCase();
        const result = await api<CodeResponse>('/api/account/send-code', {
          method: 'POST',
          body: JSON.stringify({ email: address }),
        });
        cooldown(result.retryAfter);
        setEmail(address);
        setStep('code');
        setNotice(result.message || 'Confira seu e-mail para receber o código.');
      } else if (step === 'code') {
        await api('/api/account/verify', {
          method: 'POST',
          body: JSON.stringify({ email, code: fields.get('code') }),
        });
        setStep('password');
        setNotice('E-mail verificado. Agora escolha sua senha.');
      } else {
        const password = String(fields.get('password') || '');
        const confirmation = String(fields.get('confirmation') || '');
        if (password !== confirmation) throw new Error('As senhas não coincidem.');
        const result = await api<{ redirect: string }>('/api/account/password', {
          method: 'POST',
          body: JSON.stringify({ password, confirmation }),
        });
        router.replace(result.redirect);
        router.refresh();
      }
    } catch (failure) {
      handleFailure(failure);
    } finally {
      setSending(false);
    }
  }
  async function resend() {
    if (sending || remaining > 0) return;
    setSending(true);
    setError('');
    setNotice('');
    try {
      const result = await api<CodeResponse>('/api/account/send-code', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      cooldown(result.retryAfter);
      setNotice(result.message || 'Confira seu e-mail para receber o código.');
    } catch (failure) {
      handleFailure(failure);
    } finally {
      setSending(false);
    }
  }
  return (
    <form
      method="post"
      action={
        step === 'register'
          ? '/api/register'
          : `/api/account/${step === 'email' ? 'send-code' : step === 'code' ? 'verify' : 'password'}`
      }
      onSubmit={submit}
      className="registration-form"
      aria-busy={sending}
    >
      <p role="status" className="registration-progress">
        {step === 'register'
          ? '1 / SEUS DADOS'
          : step === 'email'
            ? 'PRIMEIRO ACESSO'
            : step === 'code'
              ? '2 / VERIFIQUE SEU E-MAIL'
              : '3 / CRIE SUA SENHA'}
      </p>
      <p role="status">{notice}</p>
      <fieldset disabled={sending} key={step}>
        {step === 'register' && (
          <>
            <label>
              Nome completo
              <input name="name" required minLength={2} maxLength={100} autoComplete="name" />
            </label>
            <label>
              CPF
              <input
                name="cpf"
                onChange={(event) => maskInput(event.currentTarget, cpfMask)}
                pattern="[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2}"
                required
                maxLength={14}
                inputMode="numeric"
                placeholder="000.000.000-00"
              />
            </label>
            <label>
              E-mail
              <input name="email" type="email" required maxLength={150} autoComplete="email" />
            </label>
            <label>
              Telefone com DDD
              <input
                name="contact"
                inputMode="numeric"
                pattern="[0-9]{10,15}"
                onChange={(event) => maskInput(event.currentTarget, phoneDigits)}
                type="tel"
                required
                maxLength={15}
                autoComplete="tel"
                placeholder="(69) 99999-9999"
              />
            </label>
            <label>
              Modalidade
              <select
                name="modality"
                required
                value={modality}
                onChange={(event) => setModality(event.target.value)}
              >
                <option value="" disabled>
                  Selecione a modalidade
                </option>
                {trainingModalities.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Plano mensal
              <select name="planId" required defaultValue="" key={modality} disabled={loadingPlans}>
                <option value="" disabled>
                  {loadingPlans ? 'Carregando planos…' : 'Selecione seu plano'}
                </option>
                {plans
                  .filter((plan) => plan.modality === modality)
                  .map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} —{' '}
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(Number(plan.price))}
                      /mês
                    </option>
                  ))}
              </select>
            </label>
            {planError && <p role="alert">{planError} Reabra o cadastro para tentar novamente.</p>}
            {!loadingPlans && modality && !plans.some((plan) => plan.modality === modality) && (
              <p role="status">
                Nenhum plano disponível para esta modalidade. Consulte o professor.
              </p>
            )}
            <label>
              Dia de vencimento
              <select name="billingDay" required defaultValue="">
                <option value="" disabled>
                  Escolha o dia do mês
                </option>
                {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
                  <option key={day} value={day}>
                    Dia {day}
                  </option>
                ))}
              </select>
            </label>
            <p className="data-note">
              O vencimento será sempre no dia escolhido. Em meses sem esse dia, será no último dia
              do mês. A primeira mensalidade vence na próxima ocorrência desse dia, incluindo hoje.
            </p>
            <label className="consent">
              <input name="consent" type="checkbox" required />
              Autorizo o uso dos dados para meu cadastro e contato pela academia.
            </label>
            <p className="data-note">
              Seu plano ficará pendente de pagamento. O cadastro não realiza cobrança automática nem
              reserva de horário.
            </p>
          </>
        )}
        {step === 'email' && (
          <label>
            E-mail do cadastro
            <input name="email" type="email" required maxLength={150} autoComplete="email" />
          </label>
        )}
        {step === 'code' && (
          <>
            <p>
              Digite o código enviado para <strong>{email}</strong>.
            </p>
            <VerificationCodeInput />
            <p className="data-note">
              O código vale por 10 minutos e é de uso único. Se digitá-lo incorretamente, solicite
              um novo.
            </p>
          </>
        )}
        {step === 'password' && (
          <>
            <label>
              Crie uma senha
              <input
                name="password"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <label>
              Confirme a senha
              <input
                name="confirmation"
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <p className="data-note">Use pelo menos 10 caracteres. Não compartilhe sua senha.</p>
          </>
        )}
        <p className="form-status" role="alert">
          {error}
        </p>
        {step !== 'password' && (
          <p className="data-note" aria-live="off">
            {remaining > 0
              ? `Você poderá solicitar outro e-mail em ${remaining}s.`
              : 'O intervalo mínimo entre os envios de código é de 30 segundos.'}
          </p>
        )}
        <button
          type="submit"
          className="button red"
          disabled={
            ((step === 'email' || step === 'register') && remaining > 0) ||
            (step === 'register' &&
              (loadingPlans || !plans.some((plan) => plan.modality === modality)))
          }
        >
          {sending
            ? 'AGUARDE…'
            : (step === 'email' || step === 'register') && remaining > 0
              ? `AGUARDE ${remaining}s`
              : step === 'register'
                ? 'CADASTRAR E RECEBER CÓDIGO ↗'
                : step === 'email'
                  ? 'RECEBER CÓDIGO ↗'
                  : step === 'code'
                    ? 'VERIFICAR CÓDIGO ↗'
                    : 'CRIAR SENHA E ENTRAR ↗'}
        </button>
        {step === 'code' && (
          <>
            <button
              type="button"
              className="registration-secondary"
              onClick={resend}
              disabled={remaining > 0}
            >
              {remaining > 0 ? `Reenviar em ${remaining}s` : 'Reenviar código'}
            </button>
            <button
              type="button"
              className="registration-secondary"
              onClick={() => {
                setStep('email');
                setResendAt(0);
                setRemaining(0);
                setError('');
                setNotice('');
              }}
            >
              Usar outro e-mail
            </button>
          </>
        )}
        {step === 'password' && (
          <button
            type="button"
            className="registration-secondary"
            onClick={() => {
              setStep('email');
              setError('');
              setNotice('');
            }}
          >
            Verificar meu e-mail novamente
          </button>
        )}
      </fieldset>
      <p className="data-note">
        <Link href="/login">Já tenho uma senha. Entrar →</Link>
      </p>
      {step === 'register' && (
        <p className="data-note">
          <Link href="/primeiro-acesso">Já me cadastrei. Receber código →</Link>
        </p>
      )}
    </form>
  );
}

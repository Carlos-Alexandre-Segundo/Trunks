'use client';

import { useEffect, useState } from 'react';
import Modal from './modal';
import RegistrationForm from './registration-form';
import { api, errorMessage } from '../lib/client-api';
import { modalities } from '../lib/types';

interface TrainingPlan {
  id: number;
  name: string;
  price: string;
  timesPerWeek: string;
  modality: string | null;
}
const descriptions = [
  'Fundamentos de socos, guarda, defesa e movimentação.',
  'Técnicas de punhos, chutes, joelhos e cotovelos.',
  'Integração entre luta em pé, quedas e combate no solo.',
];
const price = (value: string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));

export default function TrainingSection() {
  const [open, setOpen] = useState(false);
  const [modality, setModality] = useState('Boxe');
  const [plans, setPlans] = useState<TrainingPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError('');
    api<{ plans: TrainingPlan[] }>('/api/training-plans')
      .then((catalog) => {
        if (active) setPlans(catalog.plans);
      })
      .catch((failure) => {
        if (active) setError(errorMessage(failure));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);
  return (
    <>
      <section className="section classes" id="aulas">
        <div className="section-heading">
          <div>
            <p className="eyebrow blue">03 / AULAS COM JOÃO FELIPE</p>
            <h2>Aprenda com quem luta.</h2>
          </div>
          <p className="classes-intro">
            Três modalidades.
            <br />O mesmo compromisso com a técnica.
          </p>
        </div>
        <div className="class-grid">
          {modalities.map((m, index) => (
            <article key={m}>
              <span className="class-number">0{index + 1} /</span>
              <h3>{m}</h3>
              <p>{descriptions[index]}</p>
              <button
                type="button"
                className="class-open"
                aria-haspopup="dialog"
                onClick={() => {
                  setModality(m);
                  setError('');
                  setOpen(true);
                }}
              >
                PLANOS E HORÁRIOS <span>↗</span>
              </button>
            </article>
          ))}
        </div>
        <p className="data-note">
          Conheça os planos mensais e faça seu cadastro. Horários e disponibilidade são confirmados
          com o professor.
        </p>
      </section>
      <Modal title={`${modality}: planos e cadastro.`} open={open} onClose={() => setOpen(false)}>
        <p className="dialog-intro">
          Consulte os planos mensais da academia. Confirme com o professor qual opção atende à
          modalidade escolhida e às aulas em grupo ou particulares.
        </p>
        <div className="training-catalog" aria-busy={loading}>
          {loading ? (
            <p role="status">Consultando planos…</p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : plans.some((plan) => plan.modality === modality) ? (
            <ul>
              {plans
                .filter((plan) => plan.modality === modality)
                .map((plan) => (
                  <li key={plan.id}>
                    <strong>{plan.name}</strong>
                    <span>{price(plan.price)} / mês</span>
                    <small>
                      {/^\d$/.test(plan.timesPerWeek)
                        ? `${plan.timesPerWeek}x por semana`
                        : plan.timesPerWeek}
                    </small>
                  </li>
                ))}
            </ul>
          ) : (
            <p>Consulte o professor para conhecer os planos disponíveis.</p>
          )}
        </div>
        <p className="data-note">
          Horários e vagas são confirmados pelo professor. Você pode manter planos em grupo e
          particulares ao mesmo tempo, com mensalidades próprias.
        </p>
        <RegistrationForm initialModality={modality} />
      </Modal>
    </>
  );
}

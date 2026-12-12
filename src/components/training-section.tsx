'use client';

import { useEffect, useRef, useState } from 'react';
import Modal from './modal';
import RegistrationForm from './registration-form';
import { api, errorMessage } from '../lib/client-api';
import { modalities } from '../lib/types';
import { scheduleFor } from '../lib/training-schedules';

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
const modalityLabels = ['Luta com os punhos', 'Técnicas de trocação', 'Artes marciais mistas'];
const price = (value: string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));

function TrainingSchedule({
  modality,
  description,
  id,
  onContinue,
}: {
  modality: string;
  description: string;
  id: string;
  onContinue: (schedule: string) => void;
}) {
  const schedule = scheduleFor(modality);
  const [scheduleChoice, setScheduleChoice] = useState('');
  const [hasScheduleInteraction, setHasScheduleInteraction] = useState(false);
  const [mobileDay, setMobileDay] = useState(schedule.days[0]);
  const scheduleTrack = useRef<HTMLDivElement>(null);
  const [scheduleEdges, setScheduleEdges] = useState({ start: true, end: false });
  function stopScrollHint() {
    setHasScheduleInteraction(true);
  }
  function scrollSchedules(direction: number, keyboard: boolean) {
    const track = scheduleTrack.current;
    if (!track) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const label = track.querySelector('h3');
    const page = track.clientWidth - (label?.getBoundingClientRect().width || 0);
    track.scrollBy({
      left: direction * page,
      behavior: reduced || keyboard ? 'instant' : 'smooth',
    });
  }
  return (
    <div
      className="class-inline-schedule"
      data-modality={modality}
      onPointerDownCapture={stopScrollHint}
      onClickCapture={stopScrollHint}
      onKeyDownCapture={stopScrollHint}
      onFocusCapture={stopScrollHint}
      onWheelCapture={stopScrollHint}
    >
      <div className="training-schedules">
        <aside className="schedule-professor" aria-label="Professor da modalidade">
          <div
            className="schedule-professor-photo"
            role="img"
            aria-label="Espaço reservado para a foto do professor"
          >
            <svg viewBox="0 0 80 96" fill="none" aria-hidden="true">
              <circle cx="40" cy="30" r="16" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M12 88V78c0-15 12-26 28-26s28 11 28 26v10"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
            <span aria-hidden="true">Foto do professor</span>
          </div>
          <div className="schedule-professor-identity">
            <p className="schedule-professor-label">PROFESSOR</p>
            <h3>A confirmar</h3>
          </div>
          <div className="schedule-lesson-description">
            <p className="schedule-professor-label">TIPO DE AULA</p>
            <h4>{modality} · técnica e fundamentos</h4>
            <p>{description}</p>
          </div>
          <details className="schedule-mobile-description">
            <summary>Sobre a aula</summary>
            <p>{description}</p>
          </details>
        </aside>
        <div className="schedule-week">
          <label className="schedule-mobile-day" htmlFor={`${id}-day`}>
            <span>Dia da aula</span>
            <select
              id={`${id}-day`}
              value={mobileDay}
              onChange={(event) => {
                setMobileDay(event.target.value);
                setScheduleChoice('');
                if (scheduleTrack.current) scheduleTrack.current.scrollLeft = 0;
                setScheduleEdges({ start: true, end: false });
              }}
            >
              {schedule.days.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <div className="schedule-toolbar">
            <p className="data-note">
              {schedule.example ? 'Horários de exemplo' : 'Horários de muay thai'}
            </p>
            <div
              className="schedule-navigation"
              role="group"
              aria-label="Navegar nos horários da semana"
            >
              <button
                type="button"
                disabled={scheduleEdges.start}
                onClick={(event) => scrollSchedules(-1, event.detail === 0)}
                aria-label="Horários anteriores"
                aria-controls={id}
              >
                ←
              </button>
              <button
                type="button"
                disabled={scheduleEdges.end}
                data-scroll-hint={!hasScheduleInteraction && !scheduleEdges.end}
                onClick={(event) => scrollSchedules(1, event.detail === 0)}
                aria-label="Próximos horários"
                aria-controls={id}
              >
                →
              </button>
            </div>
          </div>
          <div
            id={id}
            ref={scheduleTrack}
            className="schedule-board"
            onScroll={(event) => {
              const track = event.currentTarget;
              if (track.scrollLeft > 1) stopScrollHint();
              setScheduleEdges({
                start: track.scrollLeft <= 1,
                end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 1,
              });
            }}
          >
            {schedule.days.map((day) => (
              <section
                className="schedule-row"
                key={day}
                aria-label={day}
                data-mobile-active={mobileDay === day}
              >
                <h3>{day}</h3>
                {schedule.slots.map(({ time, audience }) => {
                  const choice = `${day} · ${time}${audience ? ` · ${audience}` : ''}`;
                  return (
                    <button
                      key={time}
                      type="button"
                      className="schedule-time"
                      aria-label={`${day}, ${time}${audience ? `, ${audience}` : ''}`}
                      aria-pressed={scheduleChoice === choice}
                      onClick={() => setScheduleChoice(choice)}
                    >
                      <span>{time}</span>
                      {audience && <small>{audience}</small>}
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        </div>
      </div>
      <div className="schedule-footer" data-selected={!!scheduleChoice}>
        <div role="status" aria-live="polite">
          <span>HORÁRIO SELECIONADO</span>
          <strong>{scheduleChoice || 'Escolha um dia e horário'}</strong>
        </div>
        <button
          type="button"
          className="button red"
          disabled={!scheduleChoice}
          onClick={() => {
            onContinue(scheduleChoice);
          }}
        >
          CONTINUAR <span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  );
}

export default function TrainingSection() {
  const [open, setOpen] = useState(false);
  const [expandedClass, setExpandedClass] = useState<string | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState('');
  const [modality, setModality] = useState('Boxe');
  const [plans, setPlans] = useState<TrainingPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function openBooking(chosenModality: string, schedule = '') {
    setModality(chosenModality);
    setSelectedSchedule(schedule);
    setError('');
    setOpen(true);
  }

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
            <section
              key={m}
              className="class-row"
              aria-label={m}
              data-expanded={expandedClass === m ? 'true' : 'false'}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setExpandedClass(m);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse' && !open) {
                  setExpandedClass((current) => (current === m ? null : current));
                }
              }}
            >
              <h3 className="class-row-title">
                <button
                  type="button"
                  className="class-row-heading"
                  aria-expanded={expandedClass === m}
                  aria-controls={`class-options-${index}`}
                  onClick={() => setExpandedClass((current) => (current === m ? null : m))}
                >
                  <span className="class-number">0{index + 1} /</span>
                  <span className="class-row-name">{m}</span>
                  <span className="class-row-label">{modalityLabels[index]}</span>
                  <span className="class-row-toggle" aria-hidden="true">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <path d="M5 12h14" />
                      <path className="class-row-toggle-vertical" d="M12 5v14" />
                    </svg>
                  </span>
                </button>
              </h3>
              <div
                id={`class-options-${index}`}
                className="class-row-reveal"
                inert={expandedClass !== m}
                aria-hidden={expandedClass !== m}
              >
                <div className="class-row-content">
                  <div className="class-row-details">
                    {m === 'Muay thai' ? (
                      <TrainingSchedule
                        modality={m}
                        description={descriptions[index]}
                        id={`schedule-week-times-${index}`}
                        onContinue={(schedule) => openBooking(m, schedule)}
                      />
                    ) : (
                      <div className="class-row-description">
                        <p>{descriptions[index]}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>
        <p className="data-note">
          Conheça os planos mensais e faça seu cadastro. Horários e disponibilidade são confirmados
          com o professor.
        </p>
      </section>

      <Modal title={`${modality}: planos e cadastro.`} open={open} onClose={() => setOpen(false)}>
        {selectedSchedule && (
          <p className="dialog-intro">
            Horário selecionado: <strong>{selectedSchedule}</strong>.
            {scheduleFor(modality).example
              ? ' Esta é uma opção fictícia; confirme os horários reais com o professor.'
              : ' Confirme a disponibilidade com o professor.'}
          </p>
        )}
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

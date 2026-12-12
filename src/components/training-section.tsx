'use client';

import { useEffect, useRef, useState } from 'react';
import Modal from './modal';
import LessonBookingForm from './lesson-booking-form';
import { api, errorMessage } from '../lib/client-api';
import { modalities } from '../lib/types';
import {
  scheduleFor,
  slotsForDay,
  type LessonType,
  type ScheduleRecord,
} from '../lib/training-schedules';

const descriptions = [
  'Fundamentos de socos, guarda, defesa e movimentação.',
  'Técnicas de punhos, chutes, joelhos e cotovelos.',
  'Integração entre luta em pé, quedas e combate no solo.',
];
const modalityLabels = ['Luta com os punhos', 'Técnicas de trocação', 'Artes marciais mistas'];
function TrainingSchedule({
  modality,
  description,
  id,
  schedules,
  onContinue,
}: {
  modality: string;
  description: string;
  id: string;
  schedules: ScheduleRecord[];
  onContinue: (schedule: string) => void;
}) {
  const availableTypes = (['group', 'personal'] as const).filter((type) =>
    schedules.some(
      (row) =>
        row.active &&
        row.modality.toLowerCase() === modality.toLowerCase() &&
        row.lessonType === type,
    ),
  );
  const [lessonType, setLessonType] = useState<LessonType>(
    availableTypes.includes('group') ? 'group' : 'personal',
  );
  const schedule = scheduleFor(schedules, modality, lessonType);
  const [scheduleChoice, setScheduleChoice] = useState('');
  const [hasScheduleInteraction, setHasScheduleInteraction] = useState(false);
  const [mobileDay, setMobileDay] = useState(schedule.days[0]);
  const scheduleTrack = useRef<HTMLDivElement>(null);
  const [scheduleEdges, setScheduleEdges] = useState({ start: true, end: false });
  function chooseLessonType(type: LessonType) {
    setLessonType(type);
    setMobileDay(scheduleFor(schedules, modality, type).days[0]);
    setScheduleChoice('');
    if (scheduleTrack.current) scheduleTrack.current.scrollLeft = 0;
    setScheduleEdges({ start: true, end: false });
  }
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
      data-lesson-type={lessonType}
      data-slot-count={slotsForDay(schedule, mobileDay).length}
      onPointerDownCapture={stopScrollHint}
      onClickCapture={stopScrollHint}
      onKeyDownCapture={stopScrollHint}
      onFocusCapture={stopScrollHint}
      onWheelCapture={stopScrollHint}
    >
      {availableTypes.length > 1 && (
        <div className="schedule-lesson-switch" role="group" aria-label="Tipo de aula">
          <button
            type="button"
            aria-pressed={lessonType === 'group'}
            onClick={() => chooseLessonType('group')}
          >
            Em grupo
          </button>
          <button
            type="button"
            aria-pressed={lessonType === 'personal'}
            onClick={() => chooseLessonType('personal')}
          >
            Personal
          </button>
        </div>
      )}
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
            <h4>
              {modality} · {lessonType === 'personal' ? 'personal' : 'aula em grupo'}
            </h4>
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
              {lessonType === 'personal' ? 'Horários de personal' : 'Horários em grupo'}
            </p>
            {schedule.days.some((day) => slotsForDay(schedule, day).length > 4) && (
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
            )}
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
                {slotsForDay(schedule, day).map(({ time, endTime, audience }) => {
                  const interval = endTime ? `${time} às ${endTime}` : time;
                  const choice = `${day} · ${interval}${audience ? ` · ${audience}` : ''}${lessonType === 'personal' ? ' · Personal' : ''}`;
                  return (
                    <button
                      key={time}
                      type="button"
                      className="schedule-time"
                      aria-label={`${day}, ${interval}${audience ? `, ${audience}` : ''}${lessonType === 'personal' ? ', Personal' : ''}`}
                      aria-pressed={scheduleChoice === choice}
                      onClick={() => setScheduleChoice(choice)}
                    >
                      <span>{time}</span>
                      {endTime && <small>às {endTime}</small>}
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
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState('');
  async function loadSchedules() {
    setSchedulesLoading(true);
    setScheduleError('');
    try {
      const result = await api<{ schedules: ScheduleRecord[] }>('/api/training-schedules');
      setSchedules(result.schedules);
    } catch (failure) {
      setScheduleError(errorMessage(failure));
    } finally {
      setSchedulesLoading(false);
    }
  }
  useEffect(() => {
    void loadSchedules();
  }, []);

  const [expandedClass, setExpandedClass] = useState<string | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState('');
  const [modality, setModality] = useState('Boxe');

  function openBooking(chosenModality: string, schedule = '') {
    setModality(chosenModality);
    setSelectedSchedule(schedule);
    setOpen(true);
  }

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
                    {schedulesLoading ? (
                      <p role="status">Consultando horários…</p>
                    ) : scheduleError ? (
                      <div role="alert">
                        <p>{scheduleError}</p>
                        <button
                          type="button"
                          className="plain-button"
                          onClick={() => void loadSchedules()}
                        >
                          Tentar novamente
                        </button>
                      </div>
                    ) : schedules.some(
                        (row) => row.active && row.modality.toLowerCase() === m.toLowerCase(),
                      ) ? (
                      <TrainingSchedule
                        modality={m}
                        description={descriptions[index]}
                        id={`schedule-week-times-${index}`}
                        schedules={schedules}
                        onContinue={(schedule) => openBooking(m, schedule)}
                      />
                    ) : (
                      <p>Nenhum horário publicado para esta modalidade. Consulte o professor.</p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>
        <p className="data-note">
          Escolha uma modalidade e um horário para solicitar sua aula pelo WhatsApp.
        </p>
      </section>

      <Modal title={`Agendar aula de ${modality}`} open={open} onClose={() => setOpen(false)}>
        <LessonBookingForm
          key={`${modality}-${selectedSchedule}`}
          modality={modality}
          schedule={selectedSchedule}
        />
      </Modal>
    </>
  );
}

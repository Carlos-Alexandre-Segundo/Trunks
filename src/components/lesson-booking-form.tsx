'use client';
import { useState, type FormEvent } from 'react';
import { lessonBookingURL } from '../lib/lesson-booking';
import './lesson-booking-form.css';

export default function LessonBookingForm({
  modality,
  schedule,
}: {
  modality: string;
  schedule: string;
}) {
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const url = lessonBookingURL({
        name: String(form.get('name') || ''),
        phone: String(form.get('phone') || ''),
        modality,
        schedule,
      });
      window.location.assign(url);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Confira os dados e tente novamente.');
    }
  }
  return (
    <form className="lesson-booking-form" onSubmit={submit}>
      {schedule && (
        <p className="dialog-intro lesson-booking-context">
          Horário de interesse: <strong>{schedule}</strong>.
        </p>
      )}
      <label>
        Nome
        <input
          type="text"
          name="name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={100}
          placeholder="Como podemos chamar você?"
        />
      </label>
      <label>
        Telefone com DDD
        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          inputMode="tel"
          required
          minLength={10}
          maxLength={25}
          placeholder="(69) 99999-9999"
        />
      </label>
      {error && (
        <p className="form-status" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button red">
        SOLICITAR PELO WHATSAPP <span aria-hidden="true">↗</span>
      </button>
      <p className="data-note">
        Você confirma o envio no WhatsApp. A disponibilidade será confirmada pelo professor.
      </p>
    </form>
  );
}

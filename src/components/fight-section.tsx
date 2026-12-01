'use client';
import './fight-section.css';
import { useEffect, useRef, useState } from 'react';
import { observeCountUp } from '../lib/count-up';
import { transitionDuration } from '../lib/transition-duration';
import { fights } from '../lib/fights';
import { api } from '../lib/client-api';
import type { Catalog, FightVideo } from '../lib/types';
function RecordNumber({ value, pad = 1 }: { value: number; pad?: number }) {
  return (
    <span
      className="record-number"
      data-count-to={value}
      data-count-pad={pad}
      style={{ minWidth: `${Math.max(pad, String(value).length)}ch` }}
      aria-hidden="true"
    >
      {String(value).padStart(pad, '0')}
    </span>
  );
}

export default function FightSection() {
  const overview = useRef<HTMLDivElement>(null);
  useEffect(() => observeCountUp(overview.current!), []);
  const [filter, setFilter] = useState<'all' | 'wins' | 'losses'>('all');
  const [videos, setVideos] = useState<FightVideo[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [collapsing, setCollapsing] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!collapsing) return;
    const card = list.current?.querySelector<HTMLElement>('[data-new="true"]');
    const duration = card ? transitionDuration(getComputedStyle(card).transitionDuration) : 0;
    const finish = () => {
      setExpanded(false);
      setCollapsing(false);
    };
    if (!duration) {
      finish();
      return;
    }
    const timer = window.setTimeout(finish, duration);
    return () => window.clearTimeout(timer);
  }, [collapsing]);
  useEffect(() => {
    let active = true;
    api<Catalog>('/api/catalog')
      .then((c) => {
        if (active) setVideos(c.videos);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const wins = fights.filter((f) => f.win),
    losses = fights.length - wins.length;
  const selected = fights.filter((f) => filter === 'all' || f.win === (filter === 'wins'));
  return (
    <section className="record section" id="lutas">
      <div className="section-heading">
        <div>
          <p className="record-index">02 / MMA PROFISSIONAL</p>
          <h2>Cartel &amp; lutas.</h2>
        </div>
        <a
          className="text-link"
          href="https://www.sherdog.com/fighter/Joao-Felipe-294365"
          target="_blank"
          rel="noopener noreferrer"
        >
          DADOS NO SHERDOG ↗
        </a>
      </div>
      <div className="record-overview" ref={overview}>
        <div className="record-total" data-count-group>
          <p className="record-label">CARTEL PROFISSIONAL</p>
          <strong role="img" aria-label={`${wins.length} vitórias, ${losses} derrotas, 0 empates`}>
            <RecordNumber value={wins.length} /> <span aria-hidden="true">–</span>{' '}
            <RecordNumber value={losses} /> <span aria-hidden="true">–</span>{' '}
            <RecordNumber value={0} />
          </strong>
          <p>VITÓRIAS / DERROTAS / EMPATES</p>
          <div
            className="recent-form"
            aria-label="Últimos cinco resultados, do mais recente para o mais antigo"
          >
            {fights.slice(0, 5).map((f) => (
              <b key={f.id} className={f.win ? '' : 'loss'}>
                {f.win ? 'V' : 'D'}
              </b>
            ))}
            <small>ÚLTIMAS 5 LUTAS</small>
          </div>
        </div>
        <div className="win-methods" data-count-group>
          <h3>Vitórias por método</h3>
          {['KO / TKO', 'Finalização', 'Decisão'].map((method) => {
            const count = wins.filter((f) => f.method === method).length;
            return (
              <div key={method}>
                <span>{method.toUpperCase()}</span>
                <strong
                  role="img"
                  aria-label={`${count} vitórias, ${Math.round((count / wins.length) * 100)}%`}
                >
                  <RecordNumber value={count} pad={2} />{' '}
                  <small>
                    <RecordNumber value={Math.round((count / wins.length) * 100)} />%
                  </small>
                </strong>
                <span className="method-bar" aria-hidden="true">
                  <span
                    className="method-bar-fill"
                    data-count-bar
                    style={{ width: `${(count / wins.length) * 100}%` }}
                  />
                </span>
                <meter
                  className="method-meter"
                  min={0}
                  max={wins.length}
                  value={count}
                  aria-label={`${count} vitórias por ${method}`}
                />
              </div>
            );
          })}
        </div>
      </div>
      <p className="data-note">
        Fonte: Sherdog, consultado em 11/11/2026. Há divergências entre bases. Tempos não
        confirmados aparecem como “não informado”.
      </p>
      <div className="fight-title">
        <h3>Histórico de lutas</h3>
        <div className="fight-filters" role="group" aria-label="Filtrar lutas">
          {(
            [
              ['all', 'Todas', fights.length],
              ['wins', 'Vitórias', wins.length],
              ['losses', 'Derrotas', losses],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setFilter(value);
                setCollapsing(false);
                setExpanded(false);
              }}
              aria-pressed={filter === value}
            >
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
      </div>
      <div
        id="fight-history"
        className="fight-cards"
        aria-live="polite"
        ref={list}
        data-collapsing={collapsing ? 'true' : undefined}
      >
        {(expanded ? selected : selected.slice(0, 3)).map((f, index) => {
          const video = videos.find((v) => v.fight_id === f.id)?.url;
          return (
            <article
              className="fight-card"
              key={f.id}
              data-new={expanded && index >= 3 ? 'true' : undefined}
              inert={collapsing && index >= 3 ? true : undefined}
            >
              <div className="fight-card-top">
                <span className={`outcome ${f.win ? '' : 'defeat'}`}>
                  {f.win ? 'VITÓRIA' : 'DERROTA'}
                </span>
                <span>
                  {new Date(f.date + 'T12:00:00Z').toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </span>
                <span>{f.event}</span>
              </div>
              <div className="fight-card-body">
                <div>
                  <small>JOÃO FELIPE TRUNKS</small>
                  <h3>
                    <span>vs.</span> {f.opponent}
                  </h3>
                </div>
                <dl>
                  <div>
                    <dt>MÉTODO</dt>
                    <dd>
                      {f.method}
                      <small>{f.detail}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>ROUND</dt>
                    <dd>{f.round}</dd>
                  </div>
                  <div>
                    <dt>TEMPO</dt>
                    <dd>{f.time || <small>Não informado</small>}</dd>
                  </div>
                </dl>
                <a
                  className="video-link"
                  href={
                    video ||
                    'https://www.youtube.com/results?search_query=' +
                      encodeURIComponent(`João Felipe Trunks ${f.opponent} ${f.event}`)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {video ? '▶ ASSISTIR À LUTA' : '↗ BUSCAR NO YOUTUBE'}
                </a>
              </div>
            </article>
          );
        })}
      </div>
      {selected.length > 3 && (
        <div className="actions">
          <button
            type="button"
            className="plain-button"
            aria-controls="fight-history"
            aria-expanded={expanded && !collapsing}
            onClick={() => {
              if (collapsing) setCollapsing(false);
              else if (expanded) setCollapsing(true);
              else setExpanded(true);
            }}
          >
            {collapsing
              ? 'MOSTRAR LUTAS'
              : expanded
                ? 'MOSTRAR MENOS'
                : `CARREGAR MAIS LUTAS (${selected.length - 3})`}
          </button>
        </div>
      )}
      <p className="data-note">
        “Buscar no YouTube” abre uma pesquisa pelo combate. Links diretos aparecem quando
        cadastrados pelo responsável.
      </p>
    </section>
  );
}

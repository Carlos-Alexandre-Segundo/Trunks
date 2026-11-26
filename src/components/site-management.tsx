'use client';
import { useState, type FormEvent } from 'react';
import Modal from './modal';
import { api, errorMessage } from '../lib/client-api';
import {
  modalities,
  formats,
  billings,
  statuses,
  money,
  type Plan,
  type Inquiry,
  type Catalog,
} from '../lib/types';
import { fights } from '../lib/fights';
export default function SiteManagement() {
  const [open, setOpen] = useState(false),
    [admin, setAdmin] = useState(false),
    [tab, setTab] = useState('plans');
  const [plans, setPlans] = useState<Plan[]>([]),
    [inquiries, setInquiries] = useState<Inquiry[]>([]),
    [catalog, setCatalog] = useState<Catalog>({ plans: [], videos: [] });
  const [editing, setEditing] = useState<Plan | null>(null),
    [formKey, setFormKey] = useState(0),
    [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false);
  async function refresh() {
    const [p, i, c] = await Promise.all([
      api<Plan[]>('/api/admin/plans'),
      api<Inquiry[]>('/api/admin/inquiries'),
      api<Catalog>('/api/catalog'),
    ]);
    setPlans(p);
    setInquiries(i);
    setCatalog(c);
  }
  async function openPanel() {
    setOpen(true);
    setStatus('Verificando acesso…');
    try {
      const s = await api<{ admin: boolean }>('/api/session');
      setAdmin(s.admin);
      if (s.admin) await refresh();
      setStatus('');
    } catch (e) {
      setStatus(errorMessage(e));
    }
  }
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    setBusy(true);
    try {
      await api('/api/admin-login', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(f))),
      });
      f.reset();
      setAdmin(true);
      await refresh();
      setStatus('');
    } catch (e) {
      setStatus(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api('/api/admin-login', { method: 'DELETE' });
      setAdmin(false);
      setPlans([]);
      setInquiries([]);
      setCatalog({ plans: [], videos: [] });
      setEditing(null);
      setStatus('');
    } catch (e) {
      setStatus(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function savePlan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      await api('/api/admin/plans', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          id: editing?.id,
          active: values.active === 'on',
          price_cents: values.price === '' ? null : Math.round(Number(values.price) * 100),
        }),
      });
      setEditing(null);
      setFormKey((k) => k + 1);
      await refresh();
      setStatus('Plano salvo. As opções dos alunos já foram atualizadas.');
    } catch (e) {
      setStatus(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function saveVideo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/api/admin/videos', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      await refresh();
      setStatus('Link salvo.');
    } catch (e) {
      setStatus(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function changeStatus(id: string, value: string) {
    setBusy(true);
    try {
      await api('/api/admin/inquiries', {
        method: 'PATCH',
        body: JSON.stringify({ id, status: value }),
      });
      await refresh();
      setStatus('Situação atualizada.');
    } catch (e) {
      setStatus(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        id="admin-open"
        className="text-link"
        aria-haspopup="dialog"
        onClick={openPanel}
      >
        ABRIR GESTÃO DO SITE
      </button>
      <Modal title="Área do professor." open={open} onClose={() => setOpen(false)} wide>
        {!admin ? (
          <form onSubmit={login}>
            <p className="dialog-intro">Acesso restrito ao responsável pelo site.</p>
            <label>
              Senha administrativa
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                maxLength={200}
              />
            </label>
            <p className="form-status" role="status">
              {status}
            </p>
            <button className="button red" disabled={busy}>
              ENTRAR
            </button>
          </form>
        ) : (
          <>
            <div className="admin-tabs" role="group" aria-label="Seções da gestão">
              {[
                ['plans', 'Planos e horários'],
                ['inquiries', 'Solicitações'],
                ['videos', 'Vídeos das lutas'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tab === value}
                  onClick={() => {
                    setTab(value);
                    setStatus('');
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="form-status" role="status">
              {status}
            </p>
            {tab === 'plans' && (
              <section>
                <p className="data-note">
                  Cadastre apenas opções reais. Desmarque “Disponível para consulta” para ocultar um
                  plano sem apagar o histórico.
                </p>
                <form key={formKey} onSubmit={savePlan}>
                  <div className="form-grid">
                    <label>
                      Modalidade
                      <select name="modality" defaultValue={editing?.modality || 'Boxe'}>
                        {modalities.map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Formato
                      <select name="format" defaultValue={editing?.format || 'Individual'}>
                        {formats.map((f) => (
                          <option key={f}>{f}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    Nome do plano
                    <input name="title" required maxLength={80} defaultValue={editing?.title} />
                  </label>
                  <div className="form-grid">
                    <label>
                      Frequência
                      <input
                        name="frequency"
                        required
                        maxLength={100}
                        defaultValue={editing?.frequency}
                        placeholder="Ex.: 2 aulas por semana"
                      />
                    </label>
                    <label>
                      Cobrança
                      <select name="billing" defaultValue={editing?.billing || 'Mensal'}>
                        {billings.map((b) => (
                          <option key={b}>{b}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="form-grid">
                    <label>
                      Valor (R$)
                      <input
                        name="price"
                        type="number"
                        min="0"
                        max="1000000"
                        step="0.01"
                        placeholder="Em branco = sob consulta"
                        defaultValue={
                          editing?.price_cents == null ? '' : (editing.price_cents / 100).toFixed(2)
                        }
                      />
                    </label>
                    <label>
                      Local
                      <input
                        name="location"
                        required
                        maxLength={200}
                        defaultValue={editing?.location}
                      />
                    </label>
                  </div>
                  <label>
                    Dias e horários
                    <textarea
                      name="schedule"
                      required
                      rows={2}
                      maxLength={300}
                      defaultValue={editing?.schedule}
                    />
                  </label>
                  <label className="consent">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={editing ? !!editing.active : true}
                    />
                    Disponível para consulta
                  </label>
                  <div className="actions">
                    <button className="button red" disabled={busy}>
                      SALVAR PLANO
                    </button>
                    <button
                      className="plain-button"
                      type="button"
                      onClick={() => {
                        setEditing(null);
                        setFormKey((k) => k + 1);
                        setStatus('');
                      }}
                    >
                      Limpar / novo plano
                    </button>
                  </div>
                </form>
                <h3 className="admin-heading">Planos cadastrados</h3>
                {plans.length ? (
                  plans.map((p) => (
                    <article className="admin-item" key={p.id}>
                      <div>
                        <strong>{p.title}</strong>
                        <p>
                          {p.modality} · {p.format} · {money(p)}
                        </p>
                        <p>
                          {p.schedule} · {p.active ? 'Disponível' : 'Oculto'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="plain-button"
                        onClick={() => {
                          setEditing(p);
                          setFormKey((k) => k + 1);
                          setStatus('Editando ' + p.title);
                        }}
                      >
                        Editar
                      </button>
                    </article>
                  ))
                ) : (
                  <p className="empty-state">Nenhum plano cadastrado.</p>
                )}
              </section>
            )}
            {tab === 'inquiries' && (
              <section>
                <h3 className="admin-heading">Solicitações de alunos</h3>
                <p className="data-note">
                  As 200 solicitações mais recentes. Use os dados apenas para responder ao interesse
                  nas aulas.
                </p>
                {inquiries.length ? (
                  inquiries.map((i) => (
                    <article className="admin-item inquiry" key={i.id}>
                      <div>
                        <small>
                          {new Date(i.created_at).toLocaleString('pt-BR', {
                            timeZone: 'America/Manaus',
                          })}
                        </small>
                        <h3>{i.name}</h3>
                        <p>{i.contact}</p>
                        <p>
                          {i.modality} · {i.format} · {i.plan_title}
                        </p>
                        <p>
                          <b>Preferência:</b> {i.preferred_schedule}
                        </p>
                        <p>{i.goal}</p>
                      </div>
                      <label>
                        Situação
                        <select
                          value={i.status}
                          disabled={busy}
                          onChange={(e) => changeStatus(i.id, e.target.value)}
                        >
                          {statuses.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                    </article>
                  ))
                ) : (
                  <p className="empty-state">Nenhuma solicitação recebida.</p>
                )}
              </section>
            )}
            {tab === 'videos' && (
              <section>
                <h3 className="admin-heading">Links diretos do YouTube</h3>
                <p className="data-note">
                  Confira o combate antes de cadastrar o vídeo. Deixe em branco para manter apenas a
                  busca.
                </p>
                {fights.map((f) => (
                  <form
                    className="video-form"
                    key={`${f.id}-${catalog.videos.find((v) => v.fight_id === f.id)?.url || ''}`}
                    onSubmit={saveVideo}
                  >
                    <input type="hidden" name="fight_id" value={f.id} />
                    <label>
                      Trunks vs. {f.opponent} · {f.event}
                      <input
                        type="url"
                        name="url"
                        defaultValue={catalog.videos.find((v) => v.fight_id === f.id)?.url || ''}
                        placeholder="https://www.youtube.com/watch?v=…"
                        maxLength={300}
                      />
                    </label>
                    <button className="plain-button" disabled={busy}>
                      Salvar link
                    </button>
                  </form>
                ))}
              </section>
            )}
            <div className="actions">
              <button className="plain-button" type="button" disabled={busy} onClick={logout}>
                Sair da gestão
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

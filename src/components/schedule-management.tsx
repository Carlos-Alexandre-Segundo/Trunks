'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Modal from './modal';
import { api, errorMessage } from '../lib/client-api';
import { scheduleDayNames, type ScheduleRecord } from '../lib/training-schedules';
import './schedule-management.css';
interface Catalog {
  schedules: ScheduleRecord[];
  modalities: { id: number; name: string }[];
}
export default function ScheduleManagement() {
  const [catalog, setCatalog] = useState<Catalog>({ schedules: [], modalities: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');
  const [opened, setOpened] = useState(false);
  const [editing, setEditing] = useState<ScheduleRecord | null>(null);
  const [modality, setModality] = useState('');
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('all');
  async function refresh() {
    setLoading(true);
    setError('');
    try {
      setCatalog(await api<Catalog>('/api/dashboard/schedules'));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  function edit(record: ScheduleRecord | null) {
    setEditing(record);
    setFormError('');
    setOpened(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setFormError('');
    try {
      await api('/api/dashboard/schedules', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          modality: form.get('modality'),
          lessonType: form.get('lessonType'),
          weekday: Number(form.get('weekday')),
          startTime: form.get('startTime'),
          endTime: form.get('endTime') || null,
          audience: form.get('audience') || null,
          active: form.has('active'),
        }),
      });
      setOpened(false);
      setNotice('Horário salvo no SQL Server.');
      await refresh();
    } catch (failure) {
      setFormError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }
  const rows = catalog.schedules.filter(
    (row) =>
      (!modality || row.modality === modality) &&
      (!kind || row.lessonType === kind) &&
      (status === 'all' || row.active === (status === 'active')),
  );
  return (
    <>
      <section className="dash-card dash-schedules">
        <div className="dash-card-heading">
          <div>
            <h2>Grade de aulas</h2>
            <p>Altere os horários publicados no site.</p>
          </div>
          <button
            type="button"
            className="dash-primary"
            onClick={() => edit(null)}
            disabled={loading || !catalog.modalities.length}
          >
            Novo horário
          </button>
        </div>
        {error && (
          <p className="dash-error" role="alert">
            {error}{' '}
            <button type="button" className="dash-subtle" onClick={() => void refresh()}>
              Tentar novamente
            </button>
          </p>
        )}
        {notice && (
          <p role="status" className="dash-notice">
            {notice}
          </p>
        )}
        <div className="schedule-admin-filters">
          <label>
            Modalidade
            <select value={modality} onChange={(event) => setModality(event.target.value)}>
              <option value="">Todas</option>
              {catalog.modalities.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tipo de aula
            <select value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="">Todos</option>
              <option value="group">Em grupo</option>
              <option value="personal">Personal</option>
            </select>
          </label>
          <label>
            Situação
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">Todos</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </label>
        </div>
        {loading ? (
          <p role="status">Consultando horários…</p>
        ) : rows.length ? (
          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Modalidade</th>
                  <th>Tipo</th>
                  <th>Dia</th>
                  <th>Horário</th>
                  <th>Público</th>
                  <th>Situação</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.modality}</td>
                    <td>{row.lessonType === 'personal' ? 'Personal' : 'Em grupo'}</td>
                    <td>{scheduleDayNames[row.weekday - 1]}</td>
                    <td>
                      {row.startTime}
                      {row.endTime ? ` às ${row.endTime}` : ''}
                    </td>
                    <td>{row.audience || 'Geral'}</td>
                    <td>
                      <span className={`dash-badge ${row.active ? 'positive' : ''}`}>
                        {row.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dash-subtle"
                        onClick={() => edit(row)}
                        aria-label={`Editar ${row.modality}, ${scheduleDayNames[row.weekday - 1]}, ${row.startTime}`}
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          !error && (
            <p className="dash-empty">Nenhum horário encontrado para os filtros selecionados.</p>
          )
        )}
      </section>
      <Modal
        title={editing ? 'Editar horário' : 'Novo horário'}
        open={opened}
        onClose={() => {
          if (!saving) setOpened(false);
        }}
      >
        <form className="dash-form" key={editing?.id ?? 'new'} onSubmit={save}>
          <fieldset className="schedule-admin-fields" disabled={saving}>
            <label>
              Modalidade
              <select
                name="modality"
                required
                defaultValue={editing?.modality || catalog.modalities[0]?.name}
              >
                {catalog.modalities.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tipo de aula
              <select name="lessonType" required defaultValue={editing?.lessonType || 'personal'}>
                <option value="group">Em grupo</option>
                <option value="personal">Personal</option>
              </select>
            </label>
            <label>
              Dia da semana
              <select name="weekday" required defaultValue={editing?.weekday || 1}>
                {scheduleDayNames.map((day, index) => (
                  <option key={day} value={index + 1}>
                    {day}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Início
              <input
                type="time"
                name="startTime"
                required
                step="60"
                defaultValue={editing?.startTime || ''}
              />
            </label>
            <label>
              Término
              <input type="time" name="endTime" step="60" defaultValue={editing?.endTime || ''} />
              <small>Obrigatório para Personal.</small>
            </label>
            <label>
              Público
              <select name="audience" defaultValue={editing?.audience || ''}>
                <option value="">Geral</option>
                <option value="Infantil">Infantil</option>
              </select>
            </label>
            <label className="schedule-admin-active">
              <input type="checkbox" name="active" defaultChecked={editing?.active ?? true} />{' '}
              Publicar este horário no site
            </label>
          </fieldset>
          {formError && (
            <p className="form-status dash-form-error" role="alert">
              {formError}
            </p>
          )}
          <div className="actions">
            <button type="submit" className="button red" disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar horário'}
            </button>
            <button
              type="button"
              className="plain-button"
              disabled={saving}
              onClick={() => setOpened(false)}
            >
              Cancelar
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

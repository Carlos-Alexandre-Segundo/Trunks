'use client';
import { cpfMask, phoneDigits, maskInput } from '../lib/input-masks';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Modal from './modal';
import SiteManagement from './site-management';
import ScheduleManagement from './schedule-management';
import { api, errorMessage } from '../lib/client-api';
import BrandLogo from './brand-logo';
import DashboardIcon from './dashboard-icon';
import AccountLogout from './account-logout';
import {
  applyAction,
  usersByStatus,
  currency,
  dateLabel,
  emptyData,
  withoutDemoData,
  mergeDashboardCatalog,
  invoiceStatus,
  readDashboard,
  storageKey,
  today,
  type Action,
  type DashboardData,
  type Invoice,
  type Student,
} from '../lib/dashboard-model';

const sections = [
  ['overview', 'Visão geral', '01'],
  ['students', 'Usuários', '02'],
  ['plans', 'Planos', '03'],
  ['schedules', 'Horários', '04'],
  ['enrollments', 'Matrículas', '05'],
  ['invoices', 'Mensalidades', '06'],
  ['payments', 'Pagamentos', '07'],
  ['site', 'Gestão do site', '08'],
] as const;
type Section = (typeof sections)[number][0];
type Form = 'student' | 'plan' | 'enrollment' | 'invoice' | 'payment';
const formTitles: Record<Form, string> = {
  student: 'Novo aluno',
  plan: 'Novo plano',
  enrollment: 'Nova matrícula',
  invoice: 'Nova mensalidade',
  payment: 'Registrar recebimento',
};
const moneyValue = (form: FormData, key: string) => Math.round(Number(form.get(key)) * 100);
const value = (form: FormData, key: string) => String(form.get(key) || '').trim();

function Badge({ text }: { text: string }) {
  return (
    <span
      className={`dash-badge ${['Ativo', 'Ativa', 'Paga'].includes(text) ? 'positive' : text === 'Atrasada' ? 'negative' : ''}`}
    >
      {text}
    </span>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="dash-empty">
      <span aria-hidden="true">
        <DashboardIcon name="enrollments" />
      </span>
      <p>{children}</p>
    </div>
  );
}

export default function ProfessorDashboard({
  accountName,
  roleName,
}: {
  accountName: string;
  roleName: string;
}) {
  const initials = accountName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((_, index, parts) => index === 0 || index === parts.length - 1)
    .join('')
    .toUpperCase();
  const roleLabel = roleName === 'ADMIN' ? 'Administrador' : 'Professor';
  const [section, setSection] = useState<Section>('overview');
  const [data, setData] = useState<DashboardData>(emptyData);
  const [pendingPlanIds, setPendingPlanIds] = useState<string[]>([]);
  const planStatusRequests = useRef(new Set<string>());
  const [modalities, setModalities] = useState<{ id: number; name: string }[]>([]);
  const [catalogPlans, setCatalogPlans] = useState<DashboardData['plans']>([]);
  const pendingStudentIds = useRef(new Set<string>());
  const [pendingStudents, setPendingStudents] = useState<string[]>([]);
  const [studentFeedback, setStudentFeedback] = useState<
    Record<string, { message: string; error: boolean }>
  >({});
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [editingPlan, setEditingPlan] = useState<DashboardData['plans'][number] | null>(null);
  const [formError, setFormError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Todas');
  const [showInactiveUsers, setShowInactiveUsers] = useState(false);
  const visibleUsers = usersByStatus(data.students, showInactiveUsers, query);
  const [selectedPlan, setSelectedPlan] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState('');
  const [selectedEnrollment, setSelectedEnrollment] = useState('');
  const date = loaded ? today() : '';
  const month = date.slice(0, 7);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const existing = raw ? readDashboard(raw) : emptyData();
      const initial = withoutDemoData(existing);
      if (initial !== existing) localStorage.setItem(storageKey, JSON.stringify(initial));
      setData(initial);
      setLoadError('');
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Não foi possível ler os dados deste navegador. Os dados existentes foram preservados. Libere o armazenamento ou utilize o navegador onde fez os cadastros.',
      );
    }
    void refreshCatalog();
    setLoaded(true);
    const changed = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      try {
        setData(event.newValue ? withoutDemoData(readDashboard(event.newValue)) : emptyData());
        setLoadError('');
      } catch {
        setLoadError(
          'Os dados foram alterados em outra aba e não puderam ser lidos. Nenhum dado foi sobrescrito.',
        );
      }
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  async function refreshCatalog() {
    try {
      const catalog = await api<
        Pick<DashboardData, 'students' | 'plans'> & { modalities: { id: number; name: string }[] }
      >('/api/dashboard/catalog');
      setModalities(catalog.modalities);
      setCatalogPlans(catalog.plans);
      setData((current) => mergeDashboardCatalog(current, catalog));
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Não foi possível consultar o banco.');
      return false;
    }
  }
  async function changePlanStatus(plan: DashboardData['plans'][number]) {
    if (planStatusRequests.current.has(plan.id)) return;
    planStatusRequests.current.add(plan.id);
    setPendingPlanIds((current) => [...current, plan.id]);
    try {
      const result = await api<{ active: boolean }>('/api/dashboard/catalog', {
        method: 'PATCH',
        body: JSON.stringify({ kind: 'plan-status', id: plan.id, active: !plan.active }),
      });
      const update = (plans: DashboardData['plans']) =>
        plans.map((item) => (item.id === plan.id ? { ...item, active: result.active } : item));
      setCatalogPlans(update);
      setData((current) => ({ ...current, plans: update(current.plans) }));
      setNotice(
        result.active
          ? 'Plano reativado.'
          : 'Plano desativado para novas adesões. Vínculos existentes preservados.',
      );
    } catch (failure) {
      setNotice(errorMessage(failure));
    } finally {
      planStatusRequests.current.delete(plan.id);
      setPendingPlanIds((current) => current.filter((id) => id !== plan.id));
    }
  }
  function commit(action: Action, announce = true) {
    if (!loaded || loadError) throw new Error('Resolva o acesso ao armazenamento antes de salvar.');
    // Lê a versão mais recente para não perder cadastros feitos em outra aba.
    const raw = localStorage.getItem(storageKey);
    const latest = raw ? withoutDemoData(readDashboard(raw)) : emptyData();
    const next = applyAction({ ...latest, students: data.students, plans: data.plans }, action);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      throw new Error('Não foi possível salvar. O armazenamento pode estar cheio ou bloqueado.');
    }
    setData(next);
    if (announce) setNotice('Alteração salva neste navegador.');
  }
  function startStudentUpdate(id: string) {
    if (pendingStudentIds.current.has(id)) return false;
    pendingStudentIds.current.add(id);
    setPendingStudents([...pendingStudentIds.current]);
    return true;
  }
  function finishStudentUpdate(id: string) {
    pendingStudentIds.current.delete(id);
    setPendingStudents([...pendingStudentIds.current]);
  }
  async function changeStudentStatus(id: string, active: boolean) {
    if (!startStudentUpdate(id)) return;
    setStudentFeedback((current) => ({ ...current, [id]: { message: 'Salvando…', error: false } }));
    try {
      if (id.startsWith('db-')) {
        await api('/api/dashboard/catalog', {
          method: 'PATCH',
          body: JSON.stringify({ id, active }),
        });
        setData((current) => ({
          ...current,
          students: current.students.map((student) =>
            student.id === id ? { ...student, active } : student,
          ),
        }));
      } else commit({ type: 'toggleStudent', id }, false);
      setStudentFeedback((current) => ({
        ...current,
        [id]: { message: active ? 'Aluno ativado.' : 'Aluno inativado.', error: false },
      }));
    } catch (error) {
      setStudentFeedback((current) => ({
        ...current,
        [id]: {
          message: error instanceof Error ? error.message : 'Não foi possível atualizar.',
          error: true,
        },
      }));
    } finally {
      finishStudentUpdate(id);
    }
  }
  function askToDelete(student: Student) {
    if (pendingStudentIds.current.has(student.id)) return;
    setDeleteError('');
    setDeleteTarget(student);
  }
  async function deleteStudent() {
    if (!deleteTarget || !startStudentUpdate(deleteTarget.id)) return;
    const id = deleteTarget.id;
    setDeleteError('');
    try {
      const raw = localStorage.getItem(storageKey);
      const stored = raw ? readDashboard(raw) : emptyData();
      if ([...data.enrollments, ...stored.enrollments].some((item) => item.studentId === id))
        throw new Error(
          'Este aluno possui matrículas ou mensalidades vinculadas. Inative-o para preservar o histórico.',
        );
      if (id.startsWith('db-')) {
        await api('/api/dashboard/catalog', { method: 'DELETE', body: JSON.stringify({ id }) });
        setData((current) => ({
          ...current,
          students: current.students.filter((student) => student.id !== id),
        }));
      } else commit({ type: 'deleteStudent', id }, false);
      setDeleteTarget(null);
      setNotice('Aluno excluído.');
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Não foi possível excluir o aluno.');
    } finally {
      finishStudentUpdate(id);
    }
  }
  function change(action: Action) {
    try {
      commit(action);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Não foi possível salvar.');
    }
  }
  function navigate(next: Section) {
    setSection(next);
    setQuery('');
    setFilter('Todas');
    setNotice('');
  }
  function open(next: Form, invoice = '') {
    setEditingPlan(null);
    setFormError('');
    setSelectedPlan('');
    setSelectedEnrollment('');
    setSelectedInvoice(invoice);
    setForm(next);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    if (form === 'student' || form === 'plan') {
      setSaving(true);
      setFormError('');
      try {
        await api('/api/dashboard/catalog', {
          method: form === 'plan' && editingPlan ? 'PATCH' : 'POST',
          body: JSON.stringify({
            ...Object.fromEntries(fields),
            ...(form === 'plan' && editingPlan ? { id: editingPlan.id } : {}),
            kind: form,
            consent: fields.get('consent') === 'on',
          }),
        });
        const refreshed = await refreshCatalog();
        if (refreshed)
          setNotice(
            form === 'student'
              ? 'Aluno salvo no banco. O acesso será liberado após verificar o e-mail e criar a senha em Primeiro acesso.'
              : editingPlan
                ? 'Alterações do plano salvas no banco.'
                : 'Plano salvo no banco e disponível na consulta de planos do site.',
          );
        setForm(null);
      } catch (error) {
        setFormError(error instanceof Error ? error.message : 'Não foi possível salvar.');
      } finally {
        setSaving(false);
      }
      return;
    }
    const id = crypto.randomUUID();
    try {
      if (form === 'enrollment') {
        const price = moneyValue(fields, 'price');
        const due = value(fields, 'due');
        commit({
          type: 'enrollment',
          value: {
            id,
            studentId: value(fields, 'studentId'),
            planId: selectedPlan,
            price,
            start: value(fields, 'start'),
            active: true,
          },
          invoice: {
            id: crypto.randomUUID(),
            enrollmentId: id,
            month: due.slice(0, 7),
            due,
            amount: price,
            cancelled: false,
          },
        });
      }
      if (form === 'invoice')
        commit({
          type: 'invoice',
          value: {
            id,
            enrollmentId: selectedEnrollment,
            month: value(fields, 'month'),
            due: value(fields, 'due'),
            amount: moneyValue(fields, 'amount'),
            cancelled: false,
          },
        });
      if (form === 'payment') {
        const invoice = data.invoices.find((item) => item.id === selectedInvoice);
        if (!invoice) throw new Error('Selecione uma mensalidade.');
        commit({
          type: 'payment',
          value: {
            id,
            invoiceId: invoice.id,
            amount: invoice.amount,
            date: value(fields, 'date'),
            method: value(fields, 'method'),
          },
        });
      }
      setForm(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar.');
    }
  }
  function exportData() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `trunks-cadastros-${date}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
  const studentName = (id: string) => data.students.find((item) => item.id === id)?.name || 'Aluno';
  const planName = (id: string) => data.plans.find((item) => item.id === id)?.name || 'Plano';
  const invoiceName = (invoice: Invoice) => {
    const enrollment = data.enrollments.find((item) => item.id === invoice.enrollmentId);
    return `${studentName(enrollment?.studentId || '')} · ${invoice.month.split('-').reverse().join('/')}`;
  };
  const openInvoices = data.invoices.filter(
    (item) => !['Paga', 'Cancelada'].includes(invoiceStatus(data, item, date)),
  );
  const overdue = openInvoices.filter((item) => item.due < date);
  const received = data.payments
    .filter((item) => item.date.startsWith(month))
    .reduce((sum, item) => sum + item.amount, 0);
  const expected = data.invoices
    .filter((item) => item.month === month && !item.cancelled)
    .reduce((sum, item) => sum + item.amount, 0);
  const matching = (text: string) =>
    text.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'));
  const recentPayments = [...data.payments]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const actionDisabled = !loaded || !!loadError;
  const currentPlan = data.plans.find((item) => item.id === selectedPlan);
  const currentEnrollment = data.enrollments.find((item) => item.id === selectedEnrollment);
  const currentInvoice = data.invoices.find((item) => item.id === selectedInvoice);
  const primary: Record<Section, [Form, string] | null> = {
    overview: ['student', 'Novo aluno'],
    students: ['student', 'Novo aluno'],
    plans: ['plan', 'Novo plano'],
    enrollments: ['enrollment', 'Nova matrícula'],
    invoices: ['invoice', 'Nova mensalidade'],
    payments: ['payment', 'Registrar recebimento'],
    site: null,
    schedules: null,
  };
  const invoiceTable = (invoices: Invoice[]) =>
    invoices.length ? (
      <div className="dash-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Aluno / competência</th>
              <th>Vencimento</th>
              <th>Valor</th>
              <th>Situação</th>
              <th>
                <span className="dash-sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((item) => {
              const status = invoiceStatus(data, item, date);
              return (
                <tr key={item.id}>
                  <td>
                    <strong>{invoiceName(item)}</strong>
                  </td>
                  <td>{dateLabel(item.due)}</td>
                  <td>{currency(item.amount)}</td>
                  <td>
                    <Badge text={status} />
                  </td>
                  <td>
                    {!['Paga', 'Cancelada'].includes(status) && (
                      <div className="dash-row-actions">
                        <button disabled={actionDisabled} onClick={() => open('payment', item.id)}>
                          Receber
                        </button>
                        <button
                          disabled={actionDisabled}
                          onClick={() => {
                            if (
                              window.confirm('Cancelar esta mensalidade? O histórico será mantido.')
                            )
                              change({ type: 'cancelInvoice', id: item.id });
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    ) : (
      <Empty>Nenhuma mensalidade encontrada.</Empty>
    );
  return (
    <div className="professor-dashboard dashboard-refined">
      <a href="#dashboard-content" className="skip">
        Pular para o painel
      </a>
      <aside className="dash-sidebar">
        <Link className="dash-brand" href="/" aria-label="CT Sparta — voltar ao site">
          <BrandLogo size={48} preload />
          <span className="dash-brand-copy">
            <strong>CT Sparta</strong>
            <small>Gestão da academia</small>
          </span>
        </Link>
        <p className="dash-nav-label">GERENCIAMENTO</p>
        <nav aria-label="Seções do dashboard">
          {sections.map(([key, label]) => (
            <button
              key={key}
              aria-current={section === key ? 'page' : undefined}
              onClick={() => navigate(key)}
            >
              <DashboardIcon name={key} />
              {label}
              {key === 'invoices' && overdue.length > 0 && <b>{overdue.length}</b>}
            </button>
          ))}
        </nav>
        <div className="dash-sidebar-bottom">
          <Link href="/">← Voltar ao site</Link>
          <AccountLogout />
        </div>
      </aside>
      <main className="dash-main" id="dashboard-content">
        <header className="dash-topbar">
          <span>
            CT Sparta <span aria-hidden="true">/</span>{' '}
            <strong>{sections.find((item) => item[0] === section)?.[1]}</strong>
          </span>
          <div className="dash-topbar-right">
            <div className="dash-account-copy">
              <strong>{accountName}</strong>
              <small>{roleLabel}</small>
            </div>
            <span className="dash-avatar" aria-hidden="true">
              {initials}
            </span>
          </div>
        </header>
        <div className="dash-content">
          <div className="dash-title-row">
            <div>
              <p className="dash-kicker">GESTÃO DA ACADEMIA</p>
              <h1>
                {section === 'overview'
                  ? 'Sua academia, em dia.'
                  : sections.find((item) => item[0] === section)?.[1]}
              </h1>
              <p>
                {section === 'overview'
                  ? 'Alunos, matrículas e financeiro em um só lugar.'
                  : section === 'site'
                    ? 'Acesse os controles que já existem no site.'
                    : 'Organize os cadastros e acompanhe a operação da academia.'}
              </p>
            </div>
            {primary[section] && (
              <button
                className="dash-primary"
                disabled={
                  section === 'overview' || section === 'students' || section === 'plans'
                    ? false
                    : actionDisabled
                }
                onClick={() => open(primary[section]![0])}
              >
                + {primary[section]![1]}
              </button>
            )}
          </div>
          <div className="dash-local-notice">
            <span aria-hidden="true">●</span>
            <p>
              <strong>Painel administrativo.</strong> Alunos e planos salvos no banco. Matrículas e
              financeiro ainda são locais. Recebimentos são registros manuais; nenhuma cobrança é
              processada.
            </p>
            <button onClick={exportData} disabled={actionDisabled}>
              Exportar dados ↓
            </button>
          </div>
          {loadError && (
            <p className="dash-error" role="alert">
              {loadError}
            </p>
          )}
          <p className="dash-notice" role="status">
            <span className="ui-notice-message" key={notice}>
              {notice}
            </span>
          </p>
          {!loaded ? (
            <p className="dash-loading">Carregando seus cadastros…</p>
          ) : (
            <>
              {section === 'overview' && (
                <>
                  <div className="dash-metrics">
                    <article>
                      <span>Alunos ativos</span>
                      <strong>
                        {data.students
                          .filter(
                            (item) => item.active && (!item.roleName || item.roleName === 'ALUNO'),
                          )
                          .length.toString()
                          .padStart(2, '0')}
                      </strong>
                      <small>
                        {data.enrollments.filter((item) => item.active).length} matrículas em
                        andamento
                      </small>
                    </article>
                    <article>
                      <span>Recebido neste mês</span>
                      <strong>{currency(received)}</strong>
                      <small>
                        Recebimentos registrados em {month.split('-').reverse().join('/')}
                      </small>
                    </article>
                    <article>
                      <span>A receber</span>
                      <strong>
                        {currency(openInvoices.reduce((sum, item) => sum + item.amount, 0))}
                      </strong>
                      <small>{openInvoices.length} mensalidades em aberto</small>
                    </article>
                    <article className={overdue.length ? 'dash-metric-alert' : ''}>
                      <span>Em atraso</span>
                      <strong>
                        {currency(overdue.reduce((sum, item) => sum + item.amount, 0))}
                      </strong>
                      <small>{overdue.length} mensalidades vencidas</small>
                    </article>
                  </div>
                  <div className="dash-overview-grid">
                    <section className="dash-card">
                      <div className="dash-card-heading">
                        <div>
                          <p className="dash-kicker">FINANCEIRO</p>
                          <h2>Mensalidades a acompanhar</h2>
                        </div>
                        <button className="dash-subtle" onClick={() => navigate('invoices')}>
                          Ver todas ↗
                        </button>
                      </div>
                      {invoiceTable(
                        [...openInvoices].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5),
                      )}
                    </section>
                    <section className="dash-card dash-summary">
                      <p className="dash-kicker">COMPETÊNCIA ATUAL</p>
                      <h2>Resumo do mês</h2>
                      <div className="dash-summary-value">
                        <span>Mensalidades emitidas</span>
                        <strong>{currency(expected)}</strong>
                      </div>
                      <div className="dash-summary-value">
                        <span>Quitadas desta competência</span>
                        <strong>
                          {currency(
                            data.invoices
                              .filter(
                                (item) =>
                                  item.month === month &&
                                  invoiceStatus(data, item, date) === 'Paga',
                              )
                              .reduce((sum, item) => sum + item.amount, 0),
                          )}
                        </strong>
                      </div>
                      <hr />
                      <h3>Próximos passos</h3>
                      <ol>
                        <li>Cadastre os alunos e planos.</li>
                        <li>Crie uma matrícula para emitir a primeira mensalidade.</li>
                        <li>Registre os recebimentos confirmados.</li>
                      </ol>
                    </section>
                  </div>
                  <section className="dash-card">
                    <div className="dash-card-heading">
                      <div>
                        <p className="dash-kicker">MOVIMENTAÇÕES</p>
                        <h2>Últimos recebimentos</h2>
                      </div>
                      <button className="dash-subtle" onClick={() => navigate('payments')}>
                        Ver histórico ↗
                      </button>
                    </div>
                    {recentPayments.length ? (
                      <div className="dash-payments-list">
                        {recentPayments.map((item) => (
                          <div key={item.id}>
                            <span className="dash-payment-icon" aria-hidden="true">
                              ↙
                            </span>
                            <div>
                              <strong>
                                {invoiceName(
                                  data.invoices.find((invoice) => invoice.id === item.invoiceId)!,
                                )}
                              </strong>
                              <small>
                                {item.method} · {dateLabel(item.date)}
                              </small>
                            </div>
                            <b>{currency(item.amount)}</b>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <Empty>Os recebimentos registrados aparecerão aqui.</Empty>
                    )}
                  </section>
                </>
              )}
              {section === 'schedules' && <ScheduleManagement />}
              {section === 'students' && (
                <section className="dash-card">
                  <div className="dash-card-heading">
                    <h2>
                      {showInactiveUsers ? 'Usuários inativos' : 'Usuários ativos'}{' '}
                      <span className="dash-count">{visibleUsers.length}</span>
                    </h2>
                    <button
                      type="button"
                      className="dash-subtle"
                      aria-pressed={showInactiveUsers}
                      onClick={() => setShowInactiveUsers((current) => !current)}
                    >
                      {showInactiveUsers ? 'Mostrar ativos' : 'Mostrar inativos'}
                    </button>
                    <label className="dash-search">
                      <span className="dash-sr-only">Buscar usuário</span>
                      <input
                        placeholder="Buscar por nome ou contato"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </label>
                  </div>
                  {visibleUsers.length ? (
                    <div className="dash-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Usuário</th>
                            <th>Perfil</th>
                            <th>Contato</th>
                            <th>Matrículas ativas</th>
                            <th>Situação</th>
                            <th>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleUsers.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <strong>{item.name}</strong>
                                <small>{item.email || 'Sem e-mail cadastrado'}</small>
                              </td>
                              <td>
                                {item.roleName === 'ADMIN'
                                  ? 'Administrador'
                                  : item.roleName === 'PROFESSOR'
                                    ? 'Professor'
                                    : 'Aluno'}
                              </td>
                              <td>{item.contact}</td>
                              <td>
                                {
                                  data.enrollments.filter(
                                    (enrollment) =>
                                      enrollment.studentId === item.id && enrollment.active,
                                  ).length
                                }
                              </td>
                              <td>
                                <Badge text={item.active ? 'Ativo' : 'Inativo'} />
                              </td>
                              <td className="dash-student-action-cell">
                                {(!item.roleName || item.roleName === 'ALUNO') && (
                                  <div className="dash-student-actions">
                                    <button
                                      type="button"
                                      className="dash-subtle dash-student-status"
                                      disabled={!item.id.startsWith('db-') && actionDisabled}
                                      aria-disabled={pendingStudents.includes(item.id)}
                                      aria-busy={pendingStudents.includes(item.id)}
                                      onClick={() =>
                                        void changeStudentStatus(item.id, !item.active)
                                      }
                                    >
                                      {item.active ? 'Inativar' : 'Ativar'}
                                    </button>
                                    <button
                                      type="button"
                                      className="dash-subtle dash-student-delete"
                                      aria-label={`Excluir ${item.name}`}
                                      aria-disabled={pendingStudents.includes(item.id)}
                                      onClick={() => askToDelete(item)}
                                    >
                                      Excluir
                                    </button>
                                  </div>
                                )}
                                <p
                                  className="dash-student-feedback"
                                  data-error={studentFeedback[item.id]?.error ? 'true' : undefined}
                                  role={studentFeedback[item.id]?.error ? 'alert' : 'status'}
                                >
                                  {studentFeedback[item.id]?.message || '\u00a0'}
                                </p>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Empty>
                      {query.trim()
                        ? 'Nenhum usuário corresponde à busca.'
                        : showInactiveUsers
                          ? 'Nenhum usuário inativo.'
                          : 'Nenhum usuário ativo.'}
                    </Empty>
                  )}
                  <p className="dash-footnote">
                    Inativar o cadastro bloqueia o acesso e impede novas matrículas. Matrículas e
                    cobranças existentes são mantidas.
                  </p>
                </section>
              )}
              {section === 'plans' && (
                <section className="dash-card">
                  <div className="dash-card-heading">
                    <h2>Planos da academia</h2>
                    <span className="dash-count">{catalogPlans.length} cadastrados</span>
                  </div>
                  {catalogPlans.length ? (
                    <div className="dash-plan-grid">
                      {catalogPlans.map((item) => (
                        <article key={item.id}>
                          <div>
                            <span className="dash-kicker">{item.modality}</span>
                            <Badge text={item.active ? 'Ativo' : 'Inativo'} />
                          </div>
                          <h3>{item.name}</h3>
                          <p>{item.frequency}</p>
                          <strong>
                            {currency(item.price)}
                            <small>/ mês</small>
                          </strong>
                          {roleName === 'ADMIN' && (
                            <button
                              type="button"
                              className="dash-plan-edit"
                              aria-label={`Editar plano ${item.name}`}
                              onClick={() => {
                                open('plan');
                                setEditingPlan(item);
                              }}
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="m16 3 5 5-12 12H4v-5L16 3Z" />
                                <path d="m14 5 5 5" />
                              </svg>
                              Editar plano
                            </button>
                          )}
                          {roleName === 'ADMIN' && (
                            <button
                              type="button"
                              disabled={pendingPlanIds.includes(item.id)}
                              aria-busy={pendingPlanIds.includes(item.id)}
                              className="dash-subtle"
                              onClick={() => changePlanStatus(item)}
                            >
                              {pendingPlanIds.includes(item.id)
                                ? 'Salvando…'
                                : item.active
                                  ? 'Desativar plano'
                                  : 'Reativar plano'}
                            </button>
                          )}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <Empty>Crie os planos mensais que serão oferecidos aos alunos.</Empty>
                  )}
                  <p className="dash-footnote">
                    Os planos cadastrados aqui são salvos no banco e exibidos na consulta de planos
                    do site.
                  </p>
                </section>
              )}
              {section === 'enrollments' && (
                <section className="dash-card">
                  <div className="dash-card-heading">
                    <h2>
                      Matrículas <span className="dash-count">{data.enrollments.length}</span>
                    </h2>
                  </div>
                  {data.enrollments.length ? (
                    <div className="dash-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Aluno</th>
                            <th>Plano</th>
                            <th>Valor contratado</th>
                            <th>Início</th>
                            <th>Situação</th>
                            <th>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.enrollments.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <strong>{studentName(item.studentId)}</strong>
                              </td>
                              <td>{planName(item.planId)}</td>
                              <td>{currency(item.price)}</td>
                              <td>{dateLabel(item.start)}</td>
                              <td>
                                <Badge text={item.active ? 'Ativa' : 'Encerrada'} />
                              </td>
                              <td>
                                {item.active && (
                                  <button
                                    disabled={actionDisabled}
                                    className="dash-subtle"
                                    onClick={() => {
                                      if (
                                        window.confirm(
                                          'Encerrar esta matrícula? Mensalidades e recebimentos existentes serão mantidos.',
                                        )
                                      )
                                        change({ type: 'endEnrollment', id: item.id });
                                    }}
                                  >
                                    Encerrar
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Empty>Cadastre um aluno e um plano para criar a primeira matrícula.</Empty>
                  )}
                </section>
              )}
              {section === 'invoices' && (
                <section className="dash-card">
                  <div className="dash-card-heading">
                    <h2>Mensalidades</h2>
                    <label className="dash-filter">
                      Situação
                      <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                        {['Todas', 'Em aberto', 'Atrasada', 'Paga', 'Cancelada'].map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {invoiceTable(
                    [...data.invoices]
                      .filter(
                        (item) => filter === 'Todas' || invoiceStatus(data, item, date) === filter,
                      )
                      .sort((a, b) => b.due.localeCompare(a.due)),
                  )}
                  <p className="dash-footnote">
                    Emissão manual por competência. Cada matrícula pode ter uma mensalidade não
                    cancelada por mês.
                  </p>
                </section>
              )}
              {section === 'payments' && (
                <section className="dash-card">
                  <div className="dash-card-heading">
                    <h2>Histórico de recebimentos</h2>
                    <Badge text="Registro manual" />
                  </div>
                  {data.payments.length ? (
                    <div className="dash-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Aluno / competência</th>
                            <th>Data do recebimento</th>
                            <th>Forma</th>
                            <th>Valor recebido</th>
                            <th>Situação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...data.payments]
                            .sort((a, b) => b.date.localeCompare(a.date))
                            .map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <strong>
                                    {invoiceName(
                                      data.invoices.find(
                                        (invoice) => invoice.id === item.invoiceId,
                                      )!,
                                    )}
                                  </strong>
                                </td>
                                <td>{dateLabel(item.date)}</td>
                                <td>{item.method}</td>
                                <td>{currency(item.amount)}</td>
                                <td>
                                  <Badge text="Paga" />
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Empty>Registre um recebimento vinculado a uma mensalidade.</Empty>
                  )}
                  <p className="dash-footnote">
                    Não há integração com banco ou provedor de pagamentos nesta versão.
                  </p>
                </section>
              )}
              {section === 'site' && (
                <section className="dash-card dash-site">
                  <h2>Planos publicados, solicitações e vídeos</h2>
                  <p>
                    Os controles anteriores continuam disponíveis aqui, com os dados do site e a
                    autenticação já existente. O dashboard local não utiliza esse acesso.
                  </p>
                  <SiteManagement />
                </section>
              )}
            </>
          )}
          <footer className="dash-footer">
            <span>CT Sparta Nenem Team / Trunks</span>
            <span>Feito e idealizado por Carlos Segundo</span>
          </footer>
        </div>
      </main>
      <Modal
        title="Excluir aluno?"
        open={!!deleteTarget}
        onClose={() => {
          if (!deleteTarget || !pendingStudentIds.current.has(deleteTarget.id))
            setDeleteTarget(null);
        }}
      >
        <p className="dialog-intro">
          O cadastro de <strong>{deleteTarget?.name}</strong> e o acesso dele serão removidos
          permanentemente.
        </p>
        <p className="data-note">
          Alunos com matrículas ou mensalidades vinculadas não podem ser excluídos. Nesses casos,
          use a inativação para manter o histórico.
        </p>
        <p className="form-status dash-form-error" role="alert">
          {deleteError}
        </p>
        <div className="actions">
          <button
            type="button"
            className="button red"
            onClick={() => void deleteStudent()}
            disabled={!!deleteTarget && pendingStudents.includes(deleteTarget.id)}
          >
            {deleteTarget && pendingStudents.includes(deleteTarget.id)
              ? 'Excluindo…'
              : 'Excluir aluno'}
          </button>
          <button
            type="button"
            className="plain-button"
            onClick={() => setDeleteTarget(null)}
            disabled={!!deleteTarget && pendingStudents.includes(deleteTarget.id)}
          >
            Cancelar
          </button>
        </div>
      </Modal>
      <Modal
        title={form === 'plan' && editingPlan ? 'Editar plano' : form ? formTitles[form] : ''}
        open={!!form}
        onClose={() => setForm(null)}
      >
        <form onSubmit={save} className="dash-form">
          {form === 'student' && (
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
                  inputMode="numeric"
                  maxLength={14}
                />
              </label>
              <label>
                Telefone / WhatsApp
                <input
                  name="contact"
                  inputMode="numeric"
                  pattern="[0-9]{10,15}"
                  onChange={(event) => maskInput(event.currentTarget, phoneDigits)}
                  type="tel"
                  required
                  minLength={10}
                  maxLength={15}
                  autoComplete="tel"
                />
              </label>
              <label>
                E-mail
                <input name="email" type="email" required maxLength={150} autoComplete="email" />
              </label>
              <label className="dash-consent">
                <input type="checkbox" name="consent" required /> Confirmo que tenho autorização
                para cadastrar estes dados.
              </label>
              <p>
                O aluno verifica o e-mail e define a senha pelo Primeiro acesso. Nenhuma matrícula
                ou cobrança é criada neste cadastro.
              </p>
            </>
          )}
          {form === 'plan' && (
            <div key={editingPlan?.id || 'new-plan'}>
              <label>
                Nome do plano
                <input
                  name="name"
                  defaultValue={editingPlan?.name || ''}
                  required
                  minLength={2}
                  maxLength={50}
                  placeholder="Ex.: Muay thai mensal"
                />
              </label>
              <div className="form-grid">
                <label>
                  Valor mensal (R$)
                  <input
                    name="price"
                    defaultValue={editingPlan ? (editingPlan.price / 100).toFixed(2) : ''}
                    type="number"
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    required
                  />
                </label>
              </div>
              <label>
                Modalidade
                <select name="modality" required defaultValue={editingPlan?.modality || ''}>
                  <option value="" disabled>
                    Selecione a modalidade
                  </option>
                  {modalities.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Aulas por semana
                <select
                  name="timesPerWeek"
                  required
                  defaultValue={editingPlan?.frequency.match(/^[1-7]/)?.[0] || '3'}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {form === 'enrollment' && (
            <>
              <label>
                Aluno
                <select name="studentId" required defaultValue="">
                  <option value="" disabled>
                    Selecione um aluno ativo
                  </option>
                  {data.students
                    .filter((item) => item.active && (!item.roleName || item.roleName === 'ALUNO'))
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Plano
                <select
                  required
                  value={selectedPlan}
                  onChange={(event) => setSelectedPlan(event.target.value)}
                >
                  <option value="" disabled>
                    Selecione um plano ativo
                  </option>
                  {catalogPlans
                    .filter((item) => item.active)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Valor contratado mensal (R$)
                <input
                  key={selectedPlan}
                  name="price"
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  required
                  defaultValue={currentPlan ? (currentPlan.price / 100).toFixed(2) : ''}
                />
              </label>
              <div className="form-grid">
                <label>
                  Início
                  <input name="start" type="date" required defaultValue={date} />
                </label>
                <label>
                  Primeiro vencimento
                  <input name="due" type="date" required defaultValue={date} />
                </label>
              </div>
              <p className="dialog-intro">
                Ao salvar, a primeira mensalidade é emitida pelo valor contratado. As próximas são
                emitidas manualmente.
              </p>
            </>
          )}
          {form === 'invoice' && (
            <>
              <label>
                Matrícula
                <select
                  required
                  value={selectedEnrollment}
                  onChange={(event) => setSelectedEnrollment(event.target.value)}
                >
                  <option value="" disabled>
                    Selecione uma matrícula ativa
                  </option>
                  {data.enrollments
                    .filter((item) => item.active)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {studentName(item.studentId)} · {planName(item.planId)}
                      </option>
                    ))}
                </select>
              </label>
              <div className="form-grid">
                <label>
                  Competência
                  <input name="month" type="month" required defaultValue={month} />
                </label>
                <label>
                  Vencimento
                  <input name="due" type="date" required defaultValue={date} />
                </label>
              </div>
              <label>
                Valor (R$)
                <input
                  key={selectedEnrollment}
                  name="amount"
                  type="number"
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  required
                  defaultValue={currentEnrollment ? (currentEnrollment.price / 100).toFixed(2) : ''}
                />
              </label>
            </>
          )}
          {form === 'payment' && (
            <>
              <p className="dialog-intro">
                Registre apenas valores que você já recebeu. Este formulário não cobra o aluno.
              </p>
              <label>
                Mensalidade
                <select
                  required
                  value={selectedInvoice}
                  onChange={(event) => setSelectedInvoice(event.target.value)}
                >
                  <option value="" disabled>
                    Selecione uma mensalidade em aberto
                  </option>
                  {openInvoices.map((item) => (
                    <option key={item.id} value={item.id}>
                      {invoiceName(item)} · {currency(item.amount)}
                    </option>
                  ))}
                </select>
              </label>
              {currentInvoice && (
                <div className="plan-preview">
                  Valor integral: <strong>{currency(currentInvoice.amount)}</strong>
                </div>
              )}
              <div className="form-grid">
                <label>
                  Data do recebimento
                  <input name="date" type="date" required defaultValue={date} max={date} />
                </label>
                <label>
                  Forma de pagamento
                  <select name="method">
                    {['Pix', 'Dinheiro', 'Cartão', 'Transferência'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}
          <p className="form-status dash-form-error" role="alert">
            {formError}
          </p>
          <div className="actions">
            <button
              className="button red"
              disabled={saving || (form !== 'student' && form !== 'plan' && actionDisabled)}
            >
              {saving
                ? 'SALVANDO…'
                : form === 'payment'
                  ? 'CONFIRMAR RECEBIMENTO'
                  : form === 'plan' && editingPlan
                    ? 'SALVAR ALTERAÇÕES'
                    : 'SALVAR CADASTRO'}
            </button>
            <button type="button" className="plain-button" onClick={() => setForm(null)}>
              Cancelar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

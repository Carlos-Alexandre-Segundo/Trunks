import Link from 'next/link';
import BrandLogo from './brand-logo';
import AccountLogout from './account-logout';

export interface StudentPlanView {
  id: number;
  name: string;
  modality: string | null;
  price: string;
  timesPerWeek: string;
  billingDay: number | null;
  dueDate: string;
  paidAt: string | null;
  status: string;
}
const money = (value: string) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));
const date = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

export default function StudentOverview({
  name,
  plans,
}: {
  name: string;
  plans: StudentPlanView[];
}) {
  return (
    <main className="student-page">
      <div className="student-shell">
        <header className="student-header">
          <Link href="/" className="student-brand" aria-label="CT Sparta — voltar ao site">
            <BrandLogo size={64} preload />
            <span>
              CT SPARTA<small>ÁREA DO ALUNO</small>
            </span>
          </Link>
          <AccountLogout />
        </header>
        <div className="student-welcome">
          <p className="student-eyebrow">MINHA CONTA</p>
          <h1>Olá, {name}.</h1>
          <p>Seu treino começa aqui. Acompanhe seus planos e vencimentos.</p>
        </div>
        <div className="student-layout">
          <section className="student-plans-section" aria-labelledby="student-plans-title">
            <div className="student-section-title">
              <h2 id="student-plans-title">Seus planos</h2>
              <span>
                {plans.length} {plans.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>
            {plans.length ? (
              <ul className="student-plan-list">
                {plans.map((plan) => {
                  const paid = !!plan.paidAt || plan.status.toUpperCase() === 'PAGO';
                  const tone = paid
                    ? 'paid'
                    : plan.status.toUpperCase() === 'ATRASADO'
                      ? 'overdue'
                      : ['PENDENTE', 'EM ABERTO'].includes(plan.status.toUpperCase())
                        ? 'pending'
                        : 'neutral';
                  return (
                    <li key={plan.id} className="student-plan-card">
                      <div className="student-plan-heading">
                        <div>
                          <p className="student-plan-modality">
                            {plan.modality || 'Plano de treino'}
                          </p>
                          <h3>{plan.name}</h3>
                        </div>
                        <span className={`student-status ${tone}`}>
                          <span aria-hidden="true" />
                          {paid ? 'Pago' : plan.status}
                        </span>
                      </div>
                      <p className="student-plan-price">
                        {money(plan.price)}
                        <span>/ mês</span>
                      </p>
                      <dl className="student-plan-details">
                        <div>
                          <dt>Frequência</dt>
                          <dd>
                            {plan.timesPerWeek} {plan.timesPerWeek === '1' ? 'aula' : 'aulas'} por
                            semana
                          </dd>
                        </div>
                        <div>
                          <dt>Vencimento mensal</dt>
                          <dd>
                            {plan.billingDay
                              ? `Todo dia ${plan.billingDay}`
                              : 'A definir com o professor'}
                          </dd>
                        </div>
                      </dl>
                      <div className="student-plan-due">
                        <span>Vencimento desta mensalidade</span>
                        <time dateTime={plan.dueDate.slice(0, 10)}>{date(plan.dueDate)}</time>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="student-empty">
                <h3>Seu próximo passo é escolher um plano.</h3>
                <p>
                  Você ainda não tem um plano vinculado. Combine sua matrícula e seus horários com o
                  professor.
                </p>
                <Link href="/#aulas" className="student-action">
                  Conhecer os planos <span aria-hidden="true">↗</span>
                </Link>
              </div>
            )}
          </section>
          <aside className="student-sidebar" aria-label="Informações da conta">
            <section className="student-info-card">
              <span className="student-status paid">
                <span aria-hidden="true" />
                Conta ativa
              </span>
              <h2>Tudo pronto para treinar.</h2>
              <p>Seu e-mail está verificado e seu acesso à academia está ativo.</p>
              <dl>
                <div>
                  <dt>Seus horários</dt>
                  <dd>Confirme os dias e horários das aulas com o professor.</dd>
                </div>
              </dl>
            </section>
            <section className="student-info-card student-service-note">
              <h2>Sobre pagamentos</h2>
              <p>
                O pagamento online e a troca de plano ainda não estão disponíveis. Para esses
                assuntos, fale com o professor.
              </p>
              <Link href="/#contato" className="student-text-link">
                Ir para contatos <span aria-hidden="true">↗</span>
              </Link>
            </section>
          </aside>
        </div>
        <footer className="student-footer">
          <span>CT Sparta Nenem Team / Trunks</span>
          <Link href="/">
            Voltar ao site <span aria-hidden="true">↗</span>
          </Link>
        </footer>
      </div>
    </main>
  );
}

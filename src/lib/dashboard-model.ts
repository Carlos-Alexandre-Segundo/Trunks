export interface Student {
  id: string;
  name: string;
  contact: string;
  email: string;
  active: boolean;
}
export interface LocalPlan {
  id: string;
  name: string;
  modality: string;
  frequency: string;
  price: number;
  active: boolean;
}
export interface Enrollment {
  id: string;
  studentId: string;
  planId: string;
  price: number;
  start: string;
  active: boolean;
}
export interface Invoice {
  id: string;
  enrollmentId: string;
  month: string;
  due: string;
  amount: number;
  cancelled: boolean;
}
export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  date: string;
  method: string;
}
export interface DashboardData {
  version: 1;
  students: Student[];
  plans: LocalPlan[];
  enrollments: Enrollment[];
  invoices: Invoice[];
  payments: Payment[];
}
export const storageKey = 'trunks-professor-dashboard-v1';
export const emptyData = (): DashboardData => ({
  version: 1,
  students: [],
  plans: [],
  enrollments: [],
  invoices: [],
  payments: [],
});
export const currency = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Manaus',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
export const dateLabel = (date: string) => date.split('-').reverse().join('/');
function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const validDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value + 'T12:00:00Z')) &&
  new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
const validMoney = (value: number) =>
  Number.isSafeInteger(value) && value > 0 && value <= 100000000;

export function invoiceStatus(
  data: DashboardData,
  invoice: Invoice,
  date: string,
): 'Paga' | 'Cancelada' | 'Atrasada' | 'Em aberto' {
  if (invoice.cancelled) return 'Cancelada';
  if (data.payments.some((payment) => payment.invoiceId === invoice.id)) return 'Paga';
  return invoice.due < date ? 'Atrasada' : 'Em aberto';
}

export type Action =
  | { type: 'student'; value: Student }
  | { type: 'plan'; value: LocalPlan }
  | { type: 'enrollment'; value: Enrollment; invoice: Invoice }
  | { type: 'invoice'; value: Invoice }
  | { type: 'payment'; value: Payment }
  | { type: 'toggleStudent'; id: string }
  | { type: 'togglePlan'; id: string }
  | { type: 'endEnrollment'; id: string }
  | { type: 'cancelInvoice'; id: string };

function checkInvoice(data: DashboardData, invoice: Invoice) {
  const enrollment = data.enrollments.find((item) => item.id === invoice.enrollmentId);
  requireValue(enrollment?.active, 'Selecione uma matrícula ativa.');
  requireValue(
    validMoney(invoice.amount) && validDate(invoice.due),
    'Confira o valor e o vencimento.',
  );
  requireValue(/^\d{4}-(0[1-9]|1[0-2])$/.test(invoice.month), 'Informe uma competência válida.');
  requireValue(
    invoice.month >= enrollment.start.slice(0, 7),
    'A competência não pode ser anterior à matrícula.',
  );
  requireValue(
    !data.invoices.some(
      (item) =>
        item.enrollmentId === invoice.enrollmentId &&
        item.month === invoice.month &&
        !item.cancelled,
    ),
    'Já existe uma mensalidade desta matrícula para a competência.',
  );
}

export function applyAction(data: DashboardData, action: Action): DashboardData {
  switch (action.type) {
    case 'student':
      requireValue(
        action.value.name.trim().length >= 2 &&
          action.value.name.length <= 100 &&
          action.value.contact.trim().length >= 5 &&
          action.value.contact.length <= 80,
        'Informe nome e contato válidos.',
      );
      requireValue(
        !action.value.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(action.value.email),
        'Confira o e-mail.',
      );
      return { ...data, students: [...data.students, action.value] };
    case 'plan':
      requireValue(
        action.value.name.trim().length >= 2 &&
          action.value.name.length <= 80 &&
          action.value.frequency.trim() &&
          ['Boxe', 'Muay thai', 'MMA', 'Multimodalidades'].includes(action.value.modality) &&
          validMoney(action.value.price),
        'Confira nome, modalidade, frequência e valor do plano.',
      );
      return { ...data, plans: [...data.plans, action.value] };
    case 'enrollment':
      requireValue(
        data.students.some((item) => item.id === action.value.studentId && item.active),
        'Selecione um aluno ativo.',
      );
      requireValue(
        data.plans.some((item) => item.id === action.value.planId && item.active),
        'Selecione um plano ativo.',
      );
      requireValue(
        validDate(action.value.start) && validMoney(action.value.price),
        'Confira a data e o valor contratado.',
      );
      requireValue(
        !data.enrollments.some(
          (item) =>
            item.studentId === action.value.studentId &&
            item.planId === action.value.planId &&
            item.active,
        ),
        'Este aluno já tem uma matrícula ativa neste plano.',
      );
      requireValue(
        action.invoice.enrollmentId === action.value.id &&
          action.invoice.amount === action.value.price &&
          action.invoice.due >= action.value.start,
        'Confira o vencimento da primeira mensalidade.',
      );
      const next = { ...data, enrollments: [...data.enrollments, action.value] };
      checkInvoice(next, action.invoice);
      return { ...next, invoices: [...next.invoices, action.invoice] };
    case 'invoice':
      checkInvoice(data, action.value);
      return { ...data, invoices: [...data.invoices, action.value] };
    case 'payment': {
      const invoice = data.invoices.find((item) => item.id === action.value.invoiceId);
      requireValue(
        invoice &&
          !invoice.cancelled &&
          !data.payments.some((item) => item.invoiceId === invoice.id),
        'A mensalidade já foi paga ou cancelada.',
      );
      requireValue(
        action.value.amount === invoice.amount &&
          validDate(action.value.date) &&
          action.value.date <= today() &&
          ['Pix', 'Dinheiro', 'Cartão', 'Transferência'].includes(action.value.method),
        'Confira o recebimento e a data.',
      );
      return { ...data, payments: [...data.payments, action.value] };
    }
    case 'toggleStudent':
      return {
        ...data,
        students: data.students.map((item) =>
          item.id === action.id ? { ...item, active: !item.active } : item,
        ),
      };
    case 'togglePlan':
      return {
        ...data,
        plans: data.plans.map((item) =>
          item.id === action.id ? { ...item, active: !item.active } : item,
        ),
      };
    case 'endEnrollment':
      return {
        ...data,
        enrollments: data.enrollments.map((item) =>
          item.id === action.id ? { ...item, active: false } : item,
        ),
      };
    case 'cancelInvoice':
      requireValue(
        !data.payments.some((item) => item.invoiceId === action.id),
        'Uma mensalidade paga não pode ser cancelada por este painel.',
      );
      return {
        ...data,
        invoices: data.invoices.map((item) =>
          item.id === action.id ? { ...item, cancelled: true } : item,
        ),
      };
  }
}

// shortcut: armazenamento por navegador; migrar para banco com isolamento por academia antes do uso compartilhado.
export function readDashboard(raw: string): DashboardData {
  const data: unknown = JSON.parse(raw);
  requireValue(data && typeof data === 'object', 'Arquivo local inválido.');
  const candidate = data as Record<string, unknown>;
  requireValue(candidate.version === 1, 'Versão de dados locais não reconhecida.');
  const fields: Record<string, Record<string, string>> = {
    students: {
      id: 'string',
      name: 'string',
      contact: 'string',
      email: 'string',
      active: 'boolean',
    },
    plans: {
      id: 'string',
      name: 'string',
      modality: 'string',
      frequency: 'string',
      price: 'number',
      active: 'boolean',
    },
    enrollments: {
      id: 'string',
      studentId: 'string',
      planId: 'string',
      price: 'number',
      start: 'string',
      active: 'boolean',
    },
    invoices: {
      id: 'string',
      enrollmentId: 'string',
      month: 'string',
      due: 'string',
      amount: 'number',
      cancelled: 'boolean',
    },
    payments: {
      id: 'string',
      invoiceId: 'string',
      amount: 'number',
      date: 'string',
      method: 'string',
    },
  };
  for (const [table, columns] of Object.entries(fields)) {
    const rows = candidate[table];
    requireValue(Array.isArray(rows), 'Dados locais incompletos.');
    const ids = new Set<string>();
    for (const row of rows) {
      requireValue(
        row &&
          typeof row === 'object' &&
          Object.entries(columns).every(([field, type]) => typeof row[field] === type),
        'Há um cadastro local inválido.',
      );
      requireValue(row.id && !ids.has(row.id), 'Identificadores locais inválidos.');
      requireValue(
        Object.entries(columns).every(
          ([field, type]) => type !== 'number' || validMoney(row[field]),
        ),
        'Valor financeiro inválido.',
      );
      ids.add(row.id);
    }
  }
  const result = data as DashboardData;
  requireValue(
    result.enrollments.every(
      (item) =>
        validDate(item.start) &&
        result.students.some((student) => student.id === item.studentId) &&
        result.plans.some((plan) => plan.id === item.planId),
    ),
    'Matrícula local inconsistente.',
  );
  requireValue(
    result.invoices.every(
      (item) =>
        validDate(item.due) &&
        /^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) &&
        result.enrollments.some((enrollment) => enrollment.id === item.enrollmentId),
    ),
    'Mensalidade local inconsistente.',
  );
  requireValue(
    result.payments.every(
      (item) =>
        validDate(item.date) &&
        result.invoices.some(
          (invoice) =>
            invoice.id === item.invoiceId && invoice.amount === item.amount && !invoice.cancelled,
        ),
    ),
    'Pagamento local inconsistente.',
  );
  requireValue(
    new Set(result.payments.map((item) => item.invoiceId)).size === result.payments.length,
    'Recebimentos duplicados.',
  );
  return result;
}

export function withoutDemoData(data: DashboardData): DashboardData {
  const keep = (item: { id: string }) => !item.id.startsWith('demo-');
  const cleaned: DashboardData = {
    ...data,
    students: data.students.filter(keep),
    plans: data.plans.filter(keep),
    enrollments: data.enrollments.filter(keep),
    invoices: data.invoices.filter(keep),
    payments: data.payments.filter(keep),
  };
  const changed = (['students', 'plans', 'enrollments', 'invoices', 'payments'] as const).some(
    (field) => cleaned[field].length !== data[field].length,
  );
  if (!changed) return data;
  try {
    return readDashboard(JSON.stringify(cleaned));
  } catch {
    throw new Error(
      'Existem cadastros seus vinculados aos exemplos. Os dados foram preservados; revise esses vínculos antes de remover a demonstração.',
    );
  }
}

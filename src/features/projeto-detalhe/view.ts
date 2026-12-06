import type {
  AtividadeProjeto,
  AtualizacaoProjeto,
  CamposTarefa,
  ComentarioProjeto,
  FormularioProjeto,
  FormularioTarefa,
  ItemChecklist,
  MembroProjeto,
  MudancaTarefa,
  PessoaAtribuida,
  ProjetoDetalhado,
  TarefaProjeto,
  UsuarioProjeto,
} from './types';

// prettier-ignore
export const TASK_STATUSES = [
  { key: 'pendente',     label: 'Pendente',     color: '#F59E0B', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', icon: '○' },
  { key: 'em_andamento', label: 'Em Andamento', color: '#3B82F6', bg: 'bg-blue-500/10',   border: 'border-blue-500/30',   text: 'text-blue-400',   icon: '◑' },
  { key: 'revisao',      label: 'Revisão',      color: '#8B5CF6', bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400', icon: '◕' },
  { key: 'concluida',    label: 'Concluída',    color: '#10B981', bg: 'bg-green-500/10',  border: 'border-green-500/30',  text: 'text-green-400',  icon: '●' },
];

/** Uma coluna do quadro de tarefas. */
export type ColunaTarefa = (typeof TASK_STATUSES)[number];

export const PRIORITIES = [
  { key: 'alta', label: '🔴 Alta', c: 'text-red-400' },
  { key: 'media', label: '🟡 Média', c: 'text-yellow-400' },
  { key: 'baixa', label: '🟢 Baixa', c: 'text-green-400' },
];

export const MEMBER_ROLES = ['lider', 'membro', 'auxiliar'];

export const PROJ_STATUSES = ['ativo', 'pausado', 'concluido', 'cancelado'];

// prettier-ignore
export const TASK_TYPES = [
  { key: 'tarefa',   label: '📋 Tarefa',       color: 'text-gray-300'   },
  { key: 'bug',      label: '🐛 Bug',          color: 'text-red-400'    },
  { key: 'melhoria', label: '✨ Melhoria',     color: 'text-purple-400' },
  { key: 'docs',     label: '📄 Documentação', color: 'text-blue-400'   },
  { key: 'reuniao',  label: '🗣️ Reunião',      color: 'text-yellow-400' },
  { key: 'teste',    label: '🧪 Teste',        color: 'text-teal-400'   },
];

export const TASK_TYPE_ICONS: Record<string, string> = {
  tarefa: '📋',
  bug: '🐛',
  melhoria: '✨',
  docs: '📄',
  reuniao: '🗣️',
  teste: '🧪',
};

/** As cores de destaque que o formulário de edição oferece. */
export const COVER_COLORS = [
  '#00FFA3',
  '#3B82F6',
  '#8B5CF6',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#14B8A6',
];

export const EMPTY_TASK_FORM: FormularioTarefa = {
  title: '',
  description: '',
  priority: 'media',
  assigned_to: '',
  assigned_to_name: '',
  assigned_users: [],
  estimated_hours: '',
  due_date: '',
  task_type: 'tarefa',
  assigned_cargo: '',
  checklist: [],
};

export const EMPTY_MEMBER_FORM = { user_id: '', role: 'membro' };

// ── Quadro de tarefas ────────────────────────────────────────

/** As colunas do quadro: "Revisão" só aparece quando o projeto tem revisor. */
export function columnsFor(reviewerId: string | null | undefined) {
  return TASK_STATUSES.filter(col => col.key !== 'revisao' || !!reviewerId);
}

/** Para onde dá para mover uma tarefa que está na coluna `currentKey`. */
export function moveTargets(currentKey: string, reviewerId: string | null | undefined) {
  return TASK_STATUSES.filter(s => s.key !== currentKey && (s.key !== 'revisao' || !!reviewerId));
}

/** Atrasada: prazo antes de agora e a tarefa não está na coluna de concluídas. */
export function isTaskOverdue(
  task: Pick<TarefaProjeto, 'due_date'>,
  columnKey: string,
  now: Date = new Date(),
): boolean {
  return !!task.due_date && new Date(task.due_date) < now && columnKey !== 'concluida';
}

/** O checklist da tarefa, ou lista vazia quando a coluna vem nula ou em outro formato. */
export function checklistOf(task: Pick<TarefaProjeto, 'checklist'>): ItemChecklist[] {
  return Array.isArray(task.checklist) ? task.checklist : [];
}

export function checklistProgress(checklist: ItemChecklist[]): { done: number; total: number } {
  return { done: checklist.filter(c => c.done).length, total: checklist.length };
}

/** Marca ou desmarca um item do checklist. */
export function toggleChecklistItem(checklist: ItemChecklist[], itemId: string): ItemChecklist[] {
  return checklist.map(c => (c.id === itemId ? { ...c, done: !c.done } : c));
}

export function removeChecklistItem(checklist: ItemChecklist[], itemId: string): ItemChecklist[] {
  return checklist.filter(c => c.id !== itemId);
}

// ── Formulário de tarefa ─────────────────────────────────────

/** O formulário de edição começa com os dados da tarefa (colunas vazias viram o valor padrão). */
export function taskToForm(task: TarefaProjeto): FormularioTarefa {
  return {
    title: task.title,
    description: task.description ?? '',
    priority: task.priority ?? 'media',
    assigned_to: task.assigned_to ?? '',
    assigned_to_name: task.assigned_to_name ?? '',
    assigned_users: Array.isArray(task.assigned_users) ? task.assigned_users : [],
    estimated_hours: task.estimated_hours ?? '',
    due_date: task.due_date ?? '',
    task_type: task.task_type ?? 'tarefa',
    assigned_cargo: task.assigned_cargo ?? '',
    checklist: Array.isArray(task.checklist) ? task.checklist : [],
  };
}

/** Marcar ou desmarcar uma pessoa. Escolher gente limpa o responsável único e o cargo. */
export function toggleAssignedUser(
  form: FormularioTarefa,
  user: PessoaAtribuida,
): FormularioTarefa {
  const selected = (form.assigned_users || []).some(au => au.id === user.id);
  const assigned_users = selected
    ? (form.assigned_users || []).filter(au => au.id !== user.id)
    : [...(form.assigned_users || []), { id: user.id, name: user.name }];
  return { ...form, assigned_users, assigned_to: '', assigned_to_name: '', assigned_cargo: '' };
}

/** "Equipe Toda": todos os membros do projeto que têm conta. */
export function assignWholeTeam(
  form: FormularioTarefa,
  members: MembroProjeto[],
  users: UsuarioProjeto[],
): FormularioTarefa {
  const all = members
    .map(m => {
      const u = users.find(x => x.id === m.user_id);
      return u ? { id: u.id, name: u.name } : null;
    })
    .filter((p): p is PessoaAtribuida => p !== null);
  return {
    ...form,
    assigned_users: all,
    assigned_to: '',
    assigned_to_name: '',
    assigned_cargo: '',
  };
}

/** Atribuir a um cargo limpa o responsável único e a lista de pessoas. */
export function assignCargo(form: FormularioTarefa, cargo: string): FormularioTarefa {
  return { ...form, assigned_cargo: cargo, assigned_to: '', assigned_users: [] };
}

/** O que vai para o banco: vazio vira `null` e as horas viram número. */
export function buildTaskFields(form: FormularioTarefa, users: UsuarioProjeto[]): CamposTarefa {
  const assignedUser = users.find(u => u.id === form.assigned_to);
  return {
    title: form.title,
    description: form.description || null,
    priority: form.priority,
    assigned_to: form.assigned_to || null,
    assigned_to_name: (assignedUser?.name ?? form.assigned_to_name) || null,
    assigned_users: form.assigned_users || [],
    assigned_cargo: form.assigned_cargo || null,
    estimated_hours: form.estimated_hours ? parseFloat(String(form.estimated_hours)) : null,
    due_date: form.due_date || null,
    task_type: form.task_type,
    checklist: form.checklist,
  };
}

/**
 * Manda o e-mail de tarefa atribuída? Só na criação, com e-mail configurado e quando a tarefa é
 * de outra pessoa (quem cria para si mesmo não precisa de aviso).
 */
export function shouldEmailAssignee(
  emailConfigured: boolean,
  assignedTo: string,
  profileId: string | undefined,
): boolean {
  return emailConfigured && !!assignedTo && assignedTo !== profileId;
}

// ── Edição do projeto ────────────────────────────────────────

/** O que vai para o banco ao salvar a edição: o nome do revisor vem da conta escolhida. */
export function buildProjectFields(
  form: FormularioProjeto,
  users: UsuarioProjeto[],
): AtualizacaoProjeto {
  const reviewerUser = users.find(u => u.id === form.reviewer_id);
  return {
    title: form.title,
    description: form.description,
    status: form.status,
    priority: form.priority,
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    estimated_hours: form.estimated_hours || null,
    reviewer_id: form.reviewer_id || null,
    reviewer_name: reviewerUser?.name || form.reviewer_name || null,
    cover_color: form.cover_color,
  };
}

/** Contas que ainda não são membros do projeto. */
export function availableUsers(
  users: UsuarioProjeto[],
  members: MembroProjeto[],
): UsuarioProjeto[] {
  const memberUserIds = new Set(members.map(m => m.user_id));
  return users.filter(u => !memberUserIds.has(u.id));
}

// ── Resumo do cabeçalho ──────────────────────────────────────

/** Dias até o fim do projeto (negativo se já passou), contando até o fim do dia do prazo. */
export function daysUntilDeadline(
  endDate: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (!endDate) return null;
  return Math.ceil((new Date(endDate + 'T23:59:59').getTime() - now) / 86400000);
}

/** O texto da etiqueta de prazo. */
export function deadlineLabel(days: number): string {
  if (days < 0) return `Atrasado ${Math.abs(days)}d`;
  if (days === 0) return 'Vence hoje!';
  return `${days}d restantes`;
}

/** Quanto o prazo preocupa: já passou, falta até uma semana ou sobra tempo. */
export function deadlineTone(days: number): 'late' | 'soon' | 'ok' {
  if (days < 0) return 'late';
  if (days <= 7) return 'soon';
  return 'ok';
}

/** A cor do ponto ao lado do status do projeto. */
export function statusDotColor(status: string | null | undefined): string {
  if (status === 'ativo' || status === 'andamento') return '#00FFA3';
  if (status === 'pausado') return '#FBBF24';
  if (status === 'concluido') return '#60A5FA';
  return '#F87171';
}

/** Horas registradas por uma pessoa nas atividades: se a atividade lista participantes, vale a lista. */
export function computedHoursByMember(activities: AtividadeProjeto[], userId: string): number {
  return activities.reduce((acc, a) => {
    if (Array.isArray(a.participant_users) && a.participant_users.length > 0) {
      if (a.participant_users.some(p => p.id === userId)) return acc + (a.hours_spent || 0);
    } else if (a.user_id === userId) {
      return acc + (a.hours_spent || 0);
    }
    return acc;
  }, 0);
}

export interface ResumoProjeto {
  completedTasks: number;
  /** Percentual de tarefas concluídas (0 quando não há tarefa). */
  pct: number;
  inProgress: number;
  totalComputedHours: number;
  totalEstimatedHours: number;
  daysRemaining: number | null;
}

/** As contas do cabeçalho: andamento das tarefas, horas e prazo. */
export function summarizeProject(
  project: ProjetoDetalhado | null,
  tasks: TarefaProjeto[],
  activities: AtividadeProjeto[],
  now: number = Date.now(),
): ResumoProjeto {
  const completedTasks = tasks.filter(t => t.status === 'concluida').length;
  return {
    completedTasks,
    pct: tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0,
    inProgress: tasks.filter(t => t.status === 'em_andamento').length,
    totalComputedHours: activities.reduce((acc, a) => acc + (a.hours_spent || 0), 0),
    totalEstimatedHours:
      tasks.reduce((acc, t) => acc + (t.estimated_hours || 0), 0) + (project?.estimated_hours || 0),
    daysRemaining: daysUntilDeadline(project?.end_date, now),
  };
}

/** Horas registradas sobre as estimadas, de 0 a 100. */
export function hoursProgress(computed: number, estimated: number): number {
  return Math.min(100, Math.round((computed / estimated) * 100));
}

// ── Arquivos ─────────────────────────────────────────────────

export function isImageFile(name: string): boolean {
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(name);
}

/** A "extensão" gravada no banco: o que vem depois do último ponto (sem ponto, o nome inteiro). */
export function fileExtension(name: string): string | undefined {
  return name.split('.').pop();
}

export function uploadPath(projectId: string, timestamp: number, fileName: string): string {
  return `${projectId}/${timestamp}-${fileName}`;
}

// ── Tempo real ───────────────────────────────────────────────

/** Comentário que chegou ao vivo: ignora o que a tela já tem (o próprio envio também chega). */
export function mergeComment(
  prev: ComentarioProjeto[],
  incoming: ComentarioProjeto,
): ComentarioProjeto[] {
  if (prev.some(c => c.id === incoming.id)) return prev;
  return [...prev, incoming];
}

/** Aplica uma mudança de tarefa vinda do tempo real à lista da tela. */
export function applyTaskChange(prev: TarefaProjeto[], change: MudancaTarefa): TarefaProjeto[] {
  if (change.eventType === 'DELETE') return prev.filter(t => t.id !== change.old.id);
  if (change.eventType === 'INSERT') {
    return prev.some(t => t.id === change.new.id) ? prev : [...prev, change.new];
  }
  return prev.map(t => (t.id === change.new.id ? change.new : t));
}

/** Avisa "você foi atribuído" a cada atualização de uma tarefa que está com a pessoa logada. */
export function shouldNotifyAssignment(
  change: MudancaTarefa,
  profileId: string | undefined,
): boolean {
  return (
    change.eventType === 'UPDATE' &&
    !!change.new.assigned_to &&
    !!profileId &&
    change.new.assigned_to === profileId
  );
}

import type { ProjetoForm } from '../../lib/schemas';
import type { Profile } from '../../types';
import type {
  CamposProjeto,
  ContagemMembrosPorProjeto,
  ContagemTarefasPorProjeto,
  EventoDoProjeto,
  ProjetoItem,
} from './types';

export interface TipoProjeto {
  key: string;
  label: string;
  color: string;
  emoji: string;
  desc: string;
  defaultColor: string;
}

export const TYPES: TipoProjeto[] = [
  {
    key: 'projeto',
    label: 'Projeto',
    color: '#3B82F6',
    emoji: '🚀',
    desc: 'Desenvolvimento, implementação ou produto final',
    defaultColor: '#3B82F6',
  },
  {
    key: 'atividade',
    label: 'Atividade',
    color: '#10B981',
    emoji: '⚡',
    desc: 'Tarefa pontual, workshop, evento ou treinamento',
    defaultColor: '#10B981',
  },
  {
    key: 'pesquisa',
    label: 'Pesquisa',
    color: '#8B5CF6',
    emoji: '🔬',
    desc: 'Artigo científico, estudo técnico ou levantamento',
    defaultColor: '#8B5CF6',
  },
];

export interface StatusProjeto {
  key: string;
  label: string;
  color: string;
  bg: string;
  border: string;
  dot: string;
}

export const STATUSES: StatusProjeto[] = [
  {
    key: 'ativo',
    label: 'Ativo',
    color: 'text-ohmega-green',
    bg: 'bg-ohmega-green/10',
    border: 'border-ohmega-green/30',
    dot: '#00FFA3',
  },
  {
    key: 'pausado',
    label: 'Pausado',
    color: 'text-yellow-400',
    bg: 'bg-yellow-400/10',
    border: 'border-yellow-400/30',
    dot: '#FBBF24',
  },
  {
    key: 'concluido',
    label: 'Concluído',
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
    border: 'border-blue-400/30',
    dot: '#60A5FA',
  },
  {
    key: 'cancelado',
    label: 'Cancelado',
    color: 'text-red-400',
    bg: 'bg-red-400/10',
    border: 'border-red-400/30',
    dot: '#F87171',
  },
];

export const PRIORITIES = [
  { key: 'alta', label: '🔴 Alta', c: 'text-red-400' },
  { key: 'media', label: '🟡 Média', c: 'text-yellow-400' },
  { key: 'baixa', label: '🟢 Baixa', c: 'text-green-400' },
];

/** Ordem da prioridade na lista: da mais urgente para a menos. */
const PRIORITY_ORDER = ['alta', 'media', 'baixa'];

export const COLORS = [
  '#00FFA3',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#06B6D4',
  '#A855F7',
];

export const EMPTY_FORM: ProjetoForm = {
  title: '',
  description: '',
  type: 'projeto',
  status: 'ativo',
  priority: 'media',
  start_date: '',
  end_date: '',
  estimated_hours: '',
  cover_color: '#3B82F6',
  reviewer_id: '',
  reviewer_name: '',
};

/** Status desconhecido aparece como "Ativo". */
export const getStatusCfg = (s: string): StatusProjeto =>
  STATUSES.find(x => x.key === s) ?? STATUSES[0];

/** Tipo desconhecido aparece como "Projeto". */
export const getTypeCfg = (t: string): TipoProjeto => TYPES.find(x => x.key === t) ?? TYPES[0];

/** Quantas tarefas cada projeto tem e quantas estão concluídas. */
export function countTasksByProject(
  rows: { project_id: string; status: string }[],
): ContagemTarefasPorProjeto {
  const counts: ContagemTarefasPorProjeto = {};
  rows.forEach(t => {
    if (!counts[t.project_id]) counts[t.project_id] = { total: 0, done: 0 };
    counts[t.project_id].total++;
    if (t.status === 'concluida') counts[t.project_id].done++;
  });
  return counts;
}

/** Quantos participantes cada projeto tem. */
export function countMembersByProject(rows: { project_id: string }[]): ContagemMembrosPorProjeto {
  const counts: ContagemMembrosPorProjeto = {};
  rows.forEach(m => {
    counts[m.project_id] = (counts[m.project_id] ?? 0) + 1;
  });
  return counts;
}

/** Percentual de tarefas concluídas, arredondado. Sem tarefas, 0. */
export function getProgressPct(counts: { total: number; done: number } | undefined): number {
  return counts && counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0;
}

/** Dias até o prazo (negativo se já passou), ou `null` sem prazo. */
export function getDaysLeft(endDate: string | null, now: number = Date.now()): number | null {
  return endDate ? Math.ceil((new Date(endDate).getTime() - now) / 86400000) : null;
}

export interface FiltrosProjetos {
  search: string;
  filterStatus: string;
  filterType: string;
  /** `recent`, `name`, `priority` ou `progress`. */
  sortBy: string;
}

/** Busca (título ou descrição), filtros de status e tipo, e a ordem escolhida. Não altera a lista recebida. */
export function filterAndSortProjects(
  projects: ProjetoItem[],
  { search, filterStatus, filterType, sortBy }: FiltrosProjetos,
  taskCounts: ContagemTarefasPorProjeto,
): ProjetoItem[] {
  const term = search.toLowerCase();
  return projects
    .filter(p => {
      const ms =
        !search ||
        p.title?.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term);
      const mst = filterStatus === 'all' || p.status === filterStatus;
      const mty = filterType === 'all' || p.type === filterType;
      return ms && mst && mty;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      if (sortBy === 'priority') {
        return PRIORITY_ORDER.indexOf(a.priority ?? '') - PRIORITY_ORDER.indexOf(b.priority ?? '');
      }
      if (sortBy === 'progress') {
        const pa = taskCounts[a.id];
        const pb = taskCounts[b.id];
        return (pb?.total ? pb.done / pb.total : 0) - (pa?.total ? pa.done / pa.total : 0);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
}

/** O que o formulário mostra para cada tipo: datas, horas, revisor e status só em projeto e pesquisa. */
export function getFormOptions(type: string) {
  const full = type === 'projeto' || type === 'pesquisa';
  return {
    showDates: full,
    showHours: full,
    showReviewer: full,
    showStatus: full,
    reviewerLabel: type === 'pesquisa' ? 'Orientador(a)' : 'Revisor / Supervisor',
    reviewerNone: type === 'pesquisa' ? 'orientador' : 'revisor',
    endDateLabel:
      type === 'competicao' ? 'Data da competição' : type === 'atividade' ? 'Prazo' : 'Prazo final',
    titlePlaceholderArticle: type === 'atividade' || type === 'pesquisa' ? 'a' : 'o',
  };
}

/** Os campos do formulário como o banco recebe: vazio vira `null` e as horas viram número. */
export function buildProjectFields(form: ProjetoForm): CamposProjeto {
  return {
    title: form.title,
    description: form.description || null,
    type: form.type,
    status: form.status,
    priority: form.priority,
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    estimated_hours: form.estimated_hours ? parseFloat(form.estimated_hours) : null,
    cover_color: form.cover_color,
    reviewer_id: form.reviewer_id || null,
    reviewer_name: form.reviewer_name || null,
  };
}

/**
 * Os eventos que um projeto novo cria na agenda: o prazo (se houver data final) e o início (se
 * houver data inicial diferente da final).
 */
export function buildProjectEvents(
  form: ProjetoForm,
  author: Pick<Profile, 'id' | 'name'>,
): EventoDoProjeto[] {
  const events: EventoDoProjeto[] = [];
  if (form.end_date) {
    events.push({
      title: form.title,
      description: form.description || `Prazo: ${form.title}`,
      event_date: form.end_date,
      event_type: 'entrega_projeto',
      priority: form.priority,
      status: 'pendente',
      created_by: author.id,
      created_by_name: author.name,
      recurrence_type: 'none',
    });
  }
  if (form.start_date && form.start_date !== form.end_date) {
    events.push({
      title: `Início: ${form.title}`,
      description: `Início: ${form.title}`,
      event_date: form.start_date,
      event_type: 'atividade',
      priority: form.priority,
      status: 'pendente',
      created_by: author.id,
      created_by_name: author.name,
      recurrence_type: 'none',
    });
  }
  return events;
}

/** O formulário de edição começa com os dados do projeto. */
export function formFromProject(proj: ProjetoItem): ProjetoForm {
  return {
    title: proj.title ?? '',
    description: proj.description ?? '',
    type: proj.type ?? 'projeto',
    status: proj.status ?? 'ativo',
    priority: proj.priority ?? 'media',
    start_date: proj.start_date ?? '',
    end_date: proj.end_date ?? '',
    estimated_hours: proj.estimated_hours?.toString() ?? '',
    cover_color: proj.cover_color ?? '#3B82F6',
    reviewer_id: proj.reviewer_id ?? '',
    reviewer_name: proj.reviewer_name ?? '',
  };
}

/** A cópia de um projeto: mesmo conteúdo, "(cópia)" no título e de volta ao status "ativo". */
export function buildCloneFields(proj: ProjetoItem): CamposProjeto {
  return {
    title: proj.title + ' (cópia)',
    description: proj.description,
    type: proj.type,
    status: 'ativo',
    priority: proj.priority,
    start_date: proj.start_date,
    end_date: proj.end_date,
    estimated_hours: proj.estimated_hours,
    cover_color: proj.cover_color,
    reviewer_id: proj.reviewer_id,
    reviewer_name: proj.reviewer_name,
  };
}

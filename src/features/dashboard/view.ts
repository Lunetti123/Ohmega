import { buildProjectEvents, expandRecurring, isOverdue } from '../agenda/eventos';
import type { EventoBase, EventoNaTela, ProjetoNaAgenda } from '../agenda/types';
import type { ComparacaoSemanal, MarcaEvento, TarefaDashboard } from './types';

export const PRIORITY_CFG: Record<string, { label: string; color: string; dot: string }> = {
  alta: { label: 'Alta', color: 'text-red-400', dot: 'bg-red-400' },
  media: { label: 'Média', color: 'text-yellow-400', dot: 'bg-yellow-400' },
  baixa: { label: 'Baixa', color: 'text-green-400', dot: 'bg-green-400' },
};

/** Ícone de cada ação do feed de atividade; ação desconhecida usa 📝. */
export const ACTION_ICONS: Record<string, string> = {
  'Criou evento': '📅',
  'Apagou evento': '🗑️',
  'Alterou status': '🔄',
  'Marcou como concluído': '✅',
  'Desmarcou conclusão': '↩️',
  'Atualizou perfil': '👤',
  'Fez upload de avatar': '📸',
  'Fez login': '🔐',
  'Criou comunicado': '📢',
  'Apagou comunicado': '🗑️',
  'Adicionou item': '📦',
  'Alterou role': '🛡️',
};

export const STATUS_COLORS: Record<string, string> = {
  pendente: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  em_andamento: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  revisao: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
};

export const STATUS_LABELS: Record<string, string> = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  revisao: 'Revisão',
};

/** "agora", "há 5min", "há 3h", "há 2d" e, depois de uma semana, a data. */
export function timeAgo(dateStr: string, now: number = Date.now()): string {
  const diff = (now - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'agora';
  if (diff < 3600) return `há ${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `há ${Math.floor(diff / 86400)}d`;
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

/** Ações da pessoa nos últimos 7 dias contra as 7 anteriores (`rows` traz os últimos 14). */
export function computeWeeklyComparison(
  rows: { created_at: string }[],
  now: number = Date.now(),
): ComparacaoSemanal {
  const weekAgoDate = new Date(now - 7 * 86400000);
  const thisWeek = rows.filter(r => new Date(r.created_at) >= weekAgoDate).length;
  return { thisWeek, lastWeek: rows.length - thisWeek };
}

/** As tarefas atribuídas à pessoa: direto (`assigned_to`) ou na lista de atribuídos. */
export function filterMyTasks(tasks: TarefaDashboard[], userId: string): TarefaDashboard[] {
  return tasks.filter(
    t =>
      t.assigned_to === userId ||
      (Array.isArray(t.assigned_users) && t.assigned_users.some(u => u?.id === userId)),
  );
}

/** Título de cada projeto pelo id. */
export function buildProjectMap(projects: { id: string; title: string }[]): Record<string, string> {
  const map: Record<string, string> = {};
  projects.forEach(p => {
    map[p.id] = p.title;
  });
  return map;
}

/** Dias de atraso de um evento, contando a partir de hoje (`AAAA-MM-DD`). */
export function getDaysLate(todayStr: string, eventDate: string): number {
  return Math.floor(
    (new Date(todayStr).getTime() - new Date(eventDate + 'T00:00:00').getTime()) / 86400000,
  );
}

export interface ResumoDashboard {
  /** Eventos do mês mostrado: repetições expandidas e os eventos dos projetos. */
  allEvents: EventoNaTela<EventoBase>[];
  /** Eventos de hoje em diante, do mais próximo ao mais distante (só os da agenda). */
  sortedFuture: EventoBase[];
  nextEvent: EventoBase | undefined;
  eventsThisMonth: number;
  /** Eventos atrasados (da agenda e dos projetos), na ordem em que vieram. */
  overdueList: EventoNaTela<EventoBase>[];
  overdueEvents: number;
  /** Eventos em que a pessoa está marcada e ainda não concluiu. */
  myPending: MarcaEvento[];
  /** Os próximos 5 eventos dessas marcas pendentes. */
  myUpcomingEvents: EventoBase[];
}

/** Todas as contas do painel de uma vez, a partir dos dados carregados, do mês mostrado e de hoje. */
export function buildResumo({
  rawEvents,
  projects,
  myEventMembers,
  currentDate,
  todayStr,
}: {
  rawEvents: EventoBase[];
  projects: ProjetoNaAgenda[];
  myEventMembers: MarcaEvento[];
  currentDate: Date;
  todayStr: string;
}): ResumoDashboard {
  const projectEvents = buildProjectEvents(projects, todayStr);
  const allEvents = [...expandRecurring(rawEvents, currentDate), ...projectEvents];

  const sortedFuture = [...rawEvents]
    .filter(e => e.event_date >= todayStr)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const eventsThisMonth = allEvents.filter(e => e.event_date?.startsWith(monthStr)).length;

  // Combina rawEvents + projectEvents para contagem de atrasados
  const overdueList = [...rawEvents, ...projectEvents].filter(e => isOverdue(e, todayStr));

  const myPending = myEventMembers.filter(em => !em.completed);

  // Minha agenda: eventos dos quais faço parte e que ainda não ocorreram
  const ids = new Set(myPending.map(em => em.event_id));
  const myUpcomingEvents = rawEvents
    .filter(e => ids.has(e.id) && e.event_date >= todayStr)
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .slice(0, 5);

  return {
    allEvents,
    sortedFuture,
    nextEvent: sortedFuture[0],
    eventsThisMonth,
    overdueList,
    overdueEvents: overdueList.length,
    myPending,
    myUpcomingEvents,
  };
}

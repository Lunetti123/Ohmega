/**
 * Regras de eventos que a Agenda e o Dashboard compartilham, sem React: o estilo de cada categoria,
 * a expansão das repetições, os eventos que nascem dos projetos e o que conta como atrasado.
 */
import type {
  EventoAgenda,
  EventoBase,
  EventoForm,
  EventoNaTela,
  MembroEvento,
  ProjetoNaAgenda,
} from './types';

export interface CategoriaEvento {
  key: string;
  label: string;
  emoji: string;
  color: string;
}

export const CATS: CategoriaEvento[] = [
  { key: 'reuniao', label: 'Reunião', emoji: '📋', color: '#3B82F6' },
  { key: 'coffee', label: 'Coffee Break', emoji: '☕', color: '#F59E0B' },
  { key: 'prazo', label: 'Prazo/Entrega', emoji: '🔴', color: '#EF4444' },
  { key: 'lab', label: 'Laboratório', emoji: '🔬', color: '#8B5CF6' },
  { key: 'atividade', label: 'Atividade', emoji: '⚡', color: '#10B981' },
  { key: 'apresentacao', label: 'Apresentação', emoji: '🎤', color: '#EC4899' },
  { key: 'entrega_projeto', label: 'Entrega Projeto', emoji: '📦', color: '#F97316' },
  { key: 'entrega_item', label: 'Entrega Item', emoji: '📬', color: '#14B8A6' },
  { key: 'oficina', label: 'Oficina', emoji: '🔧', color: '#6366F1' },
  { key: 'competicao', label: 'Competição', emoji: '🏆', color: '#EAB308' },
  { key: 'social', label: 'Social', emoji: '🎉', color: '#F43F5E' },
  { key: 'prova', label: 'Prova', emoji: '📝', color: '#DC2626' },
  { key: 'visita', label: 'Visita Técnica', emoji: '🏭', color: '#0EA5E9' },
  { key: 'treinamento', label: 'Treinamento', emoji: '🎓', color: '#7C3AED' },
  { key: 'manutencao', label: 'Manutenção', emoji: '🛠️', color: '#78716C' },
  { key: 'geral', label: 'Geral', emoji: '📌', color: '#6B7280' },
];

/** Categoria desconhecida cai em "Geral". */
const CATEGORIA_GERAL = CATS[CATS.length - 1];

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/** Cor e emoji de um evento: os escolhidos nele, ou os da categoria. */
export function getEventStyle(
  ev: Pick<EventoBase, 'event_type' | 'custom_color' | 'custom_emoji'>,
) {
  const c = CATS.find(x => x.key === ev.event_type) ?? CATEGORIA_GERAL;
  return { color: ev.custom_color || c.color, emoji: ev.custom_emoji || c.emoji };
}

/** `HH:MM:SS` do banco como `HH:MM`. */
export const fmtTime = (t: string | null | undefined) => (t ? t.substring(0, 5) : '');

/** O dia de hoje como `AAAA-MM-DD`, pelo relógio em UTC (assim as telas sempre calcularam). */
export function todayISO(now: Date = new Date()): string {
  return now.toISOString().split('T')[0];
}

/** O id do evento de verdade: as repetições têm o id seguido de `_data`. */
export function getRealEventId(evId: string): string {
  return evId.includes('_') ? evId.split('_')[0] : evId;
}

/**
 * Expande as repetições (diária, semanal, quinzenal e mensal) numa janela de três meses em volta do
 * mês mostrado, com no máximo 200 ocorrências por evento. Evento sem repetição passa como está.
 */
export function expandRecurring<T extends EventoBase>(
  events: T[],
  currentDate: Date,
): EventoNaTela<T>[] {
  const exp: EventoNaTela<T>[] = [];
  const mx = new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 0);
  const mn = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  for (const ev of events) {
    if (!ev.recurrence_type || ev.recurrence_type === 'none') {
      exp.push(ev);
      continue;
    }
    const s = new Date(ev.event_date + 'T00:00:00');
    const e = ev.recurrence_end_date ? new Date(ev.recurrence_end_date + 'T00:00:00') : mx;
    const c = new Date(s);
    let n = 0;
    while (c <= e && c <= mx && n < 200) {
      if (c >= mn) {
        const ds = c.toISOString().split('T')[0];
        exp.push({
          ...ev,
          event_date: ds,
          id: `${ev.id}_${ds}`,
          _isRecurrence: true,
          _baseId: ev.id,
        });
      }
      if (ev.recurrence_type === 'daily') c.setDate(c.getDate() + 1);
      else if (ev.recurrence_type === 'weekly') c.setDate(c.getDate() + 7);
      else if (ev.recurrence_type === 'biweekly') c.setDate(c.getDate() + 14);
      else if (ev.recurrence_type === 'monthly') c.setMonth(c.getMonth() + 1);
      else break;
      n++;
    }
  }
  return exp;
}

/**
 * Os eventos que vêm dos projetos: a entrega (data final) e o início. O início que já passou conta
 * como concluído, porque o projeto já começou; projeto cancelado deixa os dois cancelados.
 */
export function buildProjectEvents(
  projects: ProjetoNaAgenda[],
  todayStr: string,
): EventoNaTela<EventoAgenda>[] {
  return projects.flatMap(p => {
    const evs: EventoNaTela<EventoAgenda>[] = [];
    const projDone = p.status === 'concluido';
    const projCancelled = p.status === 'cancelado';

    // Evento de entrega (prazo final) — só se o projeto TEM end_date
    if (p.end_date) {
      evs.push({
        id: `proj_end_${p.id}`,
        title: p.title,
        event_date: p.end_date,
        start_time: null,
        end_time: null,
        event_type: 'entrega_projeto',
        custom_emoji: '📦',
        custom_color: p.cover_color ?? '#F97316',
        description: null,
        location: null,
        priority: p.priority ?? 'media',
        status: projDone ? 'concluido' : projCancelled ? 'cancelado' : 'pendente',
        _isProject: true,
        _projectId: p.id,
        created_by: null,
        created_by_name: 'Projeto',
        notify_1week: null,
        notify_1day: null,
        recurrence_type: 'none',
        recurrence_end_date: null,
      });
    }

    // Evento de início — se o start_date já passou, marcar como concluído (o projeto já começou!)
    if (p.start_date && p.start_date !== p.end_date) {
      const startPassed = p.start_date < todayStr;
      evs.push({
        id: `proj_start_${p.id}`,
        title: `Início: ${p.title}`,
        event_date: p.start_date,
        start_time: null,
        end_time: null,
        event_type: 'atividade',
        custom_emoji: '🚀',
        custom_color: p.cover_color ?? '#10B981',
        description: null,
        location: null,
        priority: p.priority ?? 'media',
        status: projCancelled ? 'cancelado' : startPassed ? 'concluido' : 'pendente',
        _isProject: true,
        _projectId: p.id,
        created_by: null,
        created_by_name: 'Projeto',
        notify_1week: null,
        notify_1day: null,
        recurrence_type: 'none',
        recurrence_end_date: null,
      });
    }
    return evs;
  });
}

/** Atrasado: a data já passou e o evento não foi concluído nem cancelado. */
export function isOverdue(
  ev: Pick<EventoBase, 'event_date' | 'status'>,
  todayStr: string,
): boolean {
  return ev.event_date < todayStr && ev.status !== 'concluido' && ev.status !== 'cancelado';
}

/** Quantos dos marcados no evento já concluíram, ou `null` se ninguém foi marcado. */
export function getProgress(
  members: Pick<MembroEvento, 'completed'>[],
): { done: number; total: number; pct: number } | null {
  if (!members.length) return null;
  const done = members.filter(m => m.completed).length;
  return { done, total: members.length, pct: Math.round((done / members.length) * 100) };
}

/** `AAAA-MM-DD` de um dia do mês mostrado (o mês de `Date` começa em 0). */
export function dayKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Dia da semana em que o mês começa (0 = domingo) e quantos dias ele tem. */
export function getMonthGrid(
  year: number,
  month: number,
): { firstWeekday: number; daysInMonth: number } {
  return {
    firstWeekday: new Date(year, month, 1).getDay(),
    daysInMonth: new Date(year, month + 1, 0).getDate(),
  };
}

export const EMPTY_EVENT_FORM: EventoForm = {
  title: '',
  description: '',
  event_date: '',
  start_time: '',
  end_time: '',
  event_type: 'geral',
  custom_emoji: '',
  custom_color: '#3B82F6',
  recurrence_type: 'none',
  recurrence_end_date: '',
  location: '',
  priority: 'media',
  status: 'pendente',
  selectedMembers: [],
  notify_1w: false,
  notify_1d: false,
};

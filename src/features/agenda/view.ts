import { canEditAnyEvent, type RoleInput } from '../../lib/permissions';
import type { CamposEvento } from './api';
import { MONTH_NAMES, getRealEventId } from './eventos';
import type {
  EventoAgenda,
  EventoBase,
  EventoForm,
  EventoNaTela,
  MembroEvento,
  UsuarioAgenda,
} from './types';

// prettier-ignore
export const EMOJIS = [
  '📋', '☕', '🔴', '🔬', '⚡', '🎤', '📦', '📬', '🔧', '🏆', '🎉', '📝', '🏭', '🎓', '🛠️', '📌',
  '🚀', '💡', '🔥', '❤️', '⭐', '🎯', '🧪', '💻', '📊', '🗓️', '🕐', '📍', '🎨', '🧠', '🤝', '🏅',
  '🔋', '⚙️', '📐', '🧲', '💰', '📎', '🔔', '✅', '❌', '⚠️', '🎵', '🍕', '🏀', '🎮', '🌟', '💪',
];

// prettier-ignore
export const COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#F97316', '#14B8A6',
  '#6366F1', '#EAB308', '#F43F5E', '#DC2626', '#0EA5E9', '#7C3AED', '#78716C', '#6B7280',
  '#22D3EE', '#A3E635', '#FB923C', '#E879F9', '#34D399', '#38BDF8', '#FACC15', '#FB7185',
];

export const RECUR = [
  { key: 'none', label: 'Não repete' },
  { key: 'daily', label: 'Diário' },
  { key: 'weekly', label: 'Semanal' },
  { key: 'biweekly', label: 'Quinzenal' },
  { key: 'monthly', label: 'Mensal' },
];

export const PRIORITIES = [
  { key: 'alta', label: '🔴 Alta', c: 'text-red-400' },
  { key: 'media', label: '🟡 Média', c: 'text-yellow-400' },
  { key: 'baixa', label: '🟢 Baixa', c: 'text-green-400' },
];

export const STATUSES = [
  { key: 'pendente', label: 'Pendente', c: 'text-yellow-500' },
  { key: 'em_andamento', label: 'Em Andamento', c: 'text-blue-400' },
  { key: 'concluido', label: 'Concluído', c: 'text-green-400' },
  { key: 'cancelado', label: 'Cancelado', c: 'text-red-500' },
];

export interface FiltrosAgenda {
  filterType: string;
  filterStatus: string;
  filterPriority: string;
}

/** Filtra por tipo, status e prioridade; `all` não filtra. Sem status vale "pendente"; sem prioridade, "média". */
export function applyFilters<T extends EventoBase & { priority?: string | null }>(
  evs: T[],
  { filterType, filterStatus, filterPriority }: FiltrosAgenda,
): T[] {
  return evs.filter(e => {
    if (filterType !== 'all' && e.event_type !== filterType) return false;
    if (filterStatus !== 'all' && (e.status ?? 'pendente') !== filterStatus) return false;
    if (filterPriority !== 'all' && (e.priority ?? 'media') !== filterPriority) return false;
    return true;
  });
}

/** Agrupa pelo mês ("Dezembro 2026"), mantendo a ordem em que os meses aparecem na lista. */
export function groupByMonth<T extends EventoBase>(events: T[]): Record<string, T[]> {
  const byMonth: Record<string, T[]> = {};
  events.forEach(ev => {
    const [y, m] = ev.event_date.split('-');
    const key = `${MONTH_NAMES[parseInt(m) - 1]} ${y}`;
    if (!byMonth[key]) byMonth[key] = [];
    byMonth[key].push(ev);
  });
  return byMonth;
}

/** As marcas de cada evento, pelo id do evento. */
export function groupMembersByEvent(rows: MembroEvento[]): Record<string, MembroEvento[]> {
  const map: Record<string, MembroEvento[]> = {};
  rows.forEach(m => {
    if (!map[m.event_id]) map[m.event_id] = [];
    map[m.event_id].push(m);
  });
  return map;
}

/** Quem está marcado no evento. A repetição usa as marcas do evento original. */
export function getEventMembers(
  eventMembers: Record<string, MembroEvento[]>,
  evId: string,
): MembroEvento[] {
  return eventMembers[getRealEventId(evId)] ?? [];
}

/** Eventos de hoje em diante (da agenda e dos projetos), do mais próximo ao mais distante. */
export function getUpcoming<T extends EventoBase>(events: T[], todayStr: string): T[] {
  return events
    .filter(e => e.event_date >= todayStr)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
}

/** Busca de responsável por nome ou e-mail, sem diferenciar maiúsculas. */
export function filterUsers(users: UsuarioAgenda[], search: string): UsuarioAgenda[] {
  const term = search.toLowerCase();
  return users.filter(
    m => m.name?.toLowerCase().includes(term) || m.email?.toLowerCase().includes(term),
  );
}

/** Marca ou desmarca uma pessoa na lista de responsáveis. */
export function toggleMember(selected: string[], uid: string): string[] {
  return selected.includes(uid) ? selected.filter(x => x !== uid) : [...selected, uid];
}

/** "Marcar todos": se todas as contas já estão marcadas, desmarca; senão marca todas. */
export function toggleAllMembers(selected: string[], allIds: string[]): string[] {
  return selected.length === allIds.length ? [] : allIds;
}

/** O formulário como o banco recebe: vazio vira `null`. */
export function buildEventFields(form: EventoForm): CamposEvento {
  return {
    title: form.title,
    description: form.description || null,
    event_date: form.event_date,
    start_time: form.start_time || null,
    end_time: form.end_time || null,
    event_type: form.event_type,
    custom_emoji: form.custom_emoji || null,
    custom_color: form.custom_color || null,
    recurrence_type: form.recurrence_type,
    recurrence_end_date: form.recurrence_end_date || null,
    location: form.location || null,
    priority: form.priority,
    status: form.status,
    notify_1week: form.notify_1w,
    notify_1day: form.notify_1d,
  };
}

/** O formulário de edição começa com os dados do evento e as pessoas já marcadas. */
export function formFromEvent(real: EventoAgenda, memberUserIds: string[]): EventoForm {
  return {
    title: real.title ?? '',
    description: real.description ?? '',
    event_date: real.event_date ?? '',
    start_time: real.start_time ?? '',
    end_time: real.end_time ?? '',
    event_type: real.event_type ?? 'geral',
    custom_emoji: real.custom_emoji ?? '',
    custom_color: real.custom_color ?? '#3B82F6',
    recurrence_type: real.recurrence_type ?? 'none',
    recurrence_end_date: real.recurrence_end_date ?? '',
    location: real.location ?? '',
    priority: real.priority ?? 'media',
    status: real.status ?? 'pendente',
    selectedMembers: memberUserIds,
    notify_1w: real.notify_1week ?? false,
    notify_1d: real.notify_1day ?? false,
  };
}

/** O evento de verdade por trás de um evento da tela (a repetição aponta para o original). */
export function findRealEvent(
  ev: EventoNaTela<EventoAgenda>,
  rawEvents: EventoAgenda[],
): EventoAgenda {
  return (
    (ev._isRecurrence
      ? rawEvents.find(r => r.id === ev._baseId)
      : rawEvents.find(r => r.id === ev.id)) ?? ev
  );
}

/** Quem criou o evento pode editar e apagar; admin e developer também. */
export function canEditEvent(
  ev: Pick<EventoAgenda, 'created_by'>,
  userId: string | undefined,
  role: RoleInput,
): boolean {
  return ev.created_by === userId || canEditAnyEvent(role);
}

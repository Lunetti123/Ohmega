import { AlertTriangle, Info, type LucideIcon } from 'lucide-react';
import type { Comunicado, FiltrosComunicados } from './types';

export interface TipoComunicado {
  key: string;
  label: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  border: string;
  text: string;
}

export const TYPES: TipoComunicado[] = [
  {
    key: 'info',
    label: 'Informativo',
    icon: Info,
    color: '#3B82F6',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/25',
    text: 'text-blue-400',
  },
  {
    key: 'aviso',
    label: 'Aviso',
    icon: AlertTriangle,
    color: '#F59E0B',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/25',
    text: 'text-yellow-400',
  },
  {
    key: 'urgente',
    label: 'Urgente',
    icon: AlertTriangle,
    color: '#EF4444',
    bg: 'bg-red-500/10',
    border: 'border-red-500/25',
    text: 'text-red-400',
  },
];

/** Tipo desconhecido aparece como "Informativo". */
export function getTypeCfg(type: string | null): TipoComunicado {
  return TYPES.find(t => t.key === type) ?? TYPES[0];
}

/** "agora mesmo", "há 5 min", "há 3h", "há 2 dias" e, depois de uma semana, a data. */
export function timeAgo(str: string, now: number = Date.now()): string {
  const diff = (now - new Date(str).getTime()) / 1000;
  if (diff < 60) return 'agora mesmo';
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`;
  if (diff < 604800) {
    return `há ${Math.floor(diff / 86400)} dia${Math.floor(diff / 86400) > 1 ? 's' : ''}`;
  }
  return new Date(str).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Filtra por tipo, por busca (título, texto ou autor) e, se pedido, só os não lidos. */
export function filterComunicados(
  items: Comunicado[],
  { filterType, search, showOnlyUnread }: FiltrosComunicados,
  readIds: ReadonlySet<string>,
): Comunicado[] {
  const term = search.toLowerCase();
  return items
    .filter(i => filterType === 'all' || i.type === filterType)
    .filter(
      i =>
        !search ||
        i.title?.toLowerCase().includes(term) ||
        i.body?.toLowerCase().includes(term) ||
        i.created_by_name?.toLowerCase().includes(term),
    )
    .filter(i => !showOnlyUnread || !readIds.has(i.id));
}

export function countUnread(items: Comunicado[], readIds: ReadonlySet<string>): number {
  return items.filter(i => !readIds.has(i.id)).length;
}

/**
 * Um comunicado que chegou pelo realtime entra na lista: os fixados ficam no topo, o novo
 * vai logo depois deles (ou no topo, se ele mesmo for fixado). Quem já está na lista é ignorado.
 */
export function addRealtimeComunicado(prev: Comunicado[], item: Comunicado): Comunicado[] {
  if (prev.some(i => i.id === item.id)) return prev;
  if (item.is_pinned) return [item, ...prev];
  const pinned = prev.filter(i => i.is_pinned);
  const rest = prev.filter(i => !i.is_pinned);
  return [...pinned, item, ...rest];
}

/** Junta a página seguinte à lista, sem repetir quem já está nela. */
export function appendMore(prev: Comunicado[], more: Comunicado[]): Comunicado[] {
  return [...prev, ...more.filter(d => !prev.some(p => p.id === d.id))];
}

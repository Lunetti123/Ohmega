import { ROLES, ROLE_LABELS, type Role } from '../../lib/permissions';
import type { Equipe, Membro, MembroEquipe } from './types';

// A cor de cada cargo é só visual e fica aqui; a lista e os nomes vêm de lib/permissions.
const ROLE_COLORS: Record<Role, string> = {
  developer: 'text-purple-400 bg-purple-400/10 border-purple-400/30',
  professora: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
  secretario: 'text-blue-400 bg-blue-400/10 border-blue-400/30',
  admin: 'text-red-400 bg-red-400/10 border-red-400/30',
  member: 'text-ohmega-green bg-ohmega-green/10 border-ohmega-green/30',
  public: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30',
};

export interface CargoOption {
  key: Role;
  label: string;
  color: string;
}

export const ROLE_OPTIONS: CargoOption[] = ROLES.map(key => ({
  key,
  label: ROLE_LABELS[key],
  color: ROLE_COLORS[key],
}));

/** Cor de uma equipe nova: a primeira da paleta. */
export const DEFAULT_TEAM_COLOR = '#00FFA3';

export const TEAM_COLORS = [
  DEFAULT_TEAM_COLOR,
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#06B6D4',
];

const PENDING_OPTION: CargoOption = {
  key: 'public',
  label: ROLE_LABELS.public,
  color: ROLE_COLORS.public,
};

/** Nome e cor do cargo. Valor desconhecido (ou vazio) aparece como conta pendente. */
export function getRoleCfg(role: string | null): CargoOption {
  return ROLE_OPTIONS.find(option => option.key === role) ?? PENDING_OPTION;
}

/** Nome do cargo nas exportações: valor desconhecido sai como veio do banco. */
export function getExportRoleLabel(role: string | null): string {
  return ROLE_OPTIONS.find(option => option.key === role)?.label ?? role ?? '';
}

/** Busca por nome ou e-mail (sem diferenciar maiúsculas) e filtro por cargo; `all` não filtra. */
export function filterMembers(members: Membro[], search: string, filterRole: string): Membro[] {
  const term = search.toLowerCase();
  return members.filter(member => {
    const matchSearch =
      !search ||
      member.name?.toLowerCase().includes(term) ||
      member.email?.toLowerCase().includes(term);
    const matchRole = filterRole === 'all' || member.role === filterRole;
    return matchSearch && matchRole;
  });
}

export interface MembrosStats {
  total: number;
  active: number;
  pending: number;
  teams: number;
}

/** Contagens do topo da tela: conta com cargo `public` está aguardando aprovação. */
export function computeStats(members: Membro[], teamsCount: number): MembrosStats {
  return {
    total: members.length,
    active: members.filter(member => member.role !== 'public').length,
    pending: members.filter(member => member.role === 'public').length,
    teams: teamsCount,
  };
}

/** Agrupa as linhas de `team_members` pelo id da equipe. */
export function groupByTeam(rows: MembroEquipe[]): Record<string, MembroEquipe[]> {
  const grouped: Record<string, MembroEquipe[]> = {};
  for (const row of rows) {
    if (!grouped[row.team_id]) grouped[row.team_id] = [];
    grouped[row.team_id].push(row);
  }
  return grouped;
}

/** Equipes de que a pessoa participa, na ordem em que as equipes aparecem. */
export function getMemberTeams(
  memberId: string,
  teams: Equipe[],
  teamMembers: Record<string, MembroEquipe[]>,
): Equipe[] {
  return teams.filter(team => teamMembers[team.id]?.some(row => row.user_id === memberId));
}

/** Data `AAAA-MM-DD` do banco como o calendário local (sem o deslocamento de fuso do `Date` puro). */
export function parseDbDate(date: string): Date {
  return new Date(date + 'T00:00:00');
}

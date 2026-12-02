import { supabase } from '../../lib/supabase';
import type { DbWrite } from '../../lib/db';
import type { CargoEquipe, Equipe, Membro, MembroEquipe } from './types';

export type ChangeRoleResult =
  | { ok: true }
  | { ok: false; kind: 'denied' | 'error'; message: string };

/**
 * Troca o cargo de um usuário em `public.users`.
 *
 * Quem decide de verdade é o banco. O gatilho `guard_users_role` recusa com erro (código 42501 ou 22023,
 * mensagem em português) e a política da tabela filtra a linha, caso em que o PostgREST responde sem erro
 * e com 0 linhas. Os dois precisam virar aviso na tela: antes, o app mostrava "cargo atualizado" mesmo
 * quando o banco recusava, e ainda gravava a auditoria de uma troca que não aconteceu.
 */
export async function changeUserRole(userId: string, newRole: string): Promise<ChangeRoleResult> {
  const { data, error } = await supabase
    .from('users')
    .update({ role: newRole })
    .eq('id', userId)
    .select('id');

  if (error) {
    const denied = error.code === '42501' || error.code === '22023';
    return {
      ok: false,
      kind: denied ? 'denied' : 'error',
      message: denied ? error.message : 'Erro ao alterar cargo.',
    };
  }

  if (!data || data.length === 0) {
    return {
      ok: false,
      kind: 'denied',
      message: 'Você não tem permissão para alterar este cargo.',
    };
  }

  return { ok: true };
}

const MEMBRO_COLUMNS = 'id, name, email, role, avatar_url, joined_project_at';
const EQUIPE_COLUMNS = 'id, name, description, color, created_by';
const MEMBRO_EQUIPE_COLUMNS = 'id, team_id, user_id, sub_role, sub_role_description';
const CARGO_COLUMNS = 'id, name, description, color';

/** O que a tela de equipe carrega de uma vez. Cada lista vem `null` quando a consulta dela falhou. */
export interface DadosEquipe {
  members: Membro[] | null;
  teams: Equipe[] | null;
  teamMembers: MembroEquipe[] | null;
  teamRoles: CargoEquipe[] | null;
}

/** Contas, equipes, quem está em cada equipe e os cargos de equipe, em paralelo. */
export async function fetchDadosEquipe(): Promise<DadosEquipe> {
  const [membersRes, teamsRes, teamMembersRes, rolesRes] = await Promise.all([
    supabase
      .from('users')
      .select(MEMBRO_COLUMNS)
      .order('created_at', { ascending: true })
      .limit(200),
    supabase.from('teams').select(EQUIPE_COLUMNS).order('created_at', { ascending: true }),
    supabase.from('team_members').select(MEMBRO_EQUIPE_COLUMNS),
    supabase.from('team_roles').select(CARGO_COLUMNS).order('name'),
  ]);

  return {
    members: membersRes.data as Membro[] | null,
    teams: teamsRes.data as Equipe[] | null,
    teamMembers: teamMembersRes.data as MembroEquipe[] | null,
    teamRoles: rolesRes.data as CargoEquipe[] | null,
  };
}

export async function createTeam(input: {
  name: string;
  description: string | null;
  color: string;
  created_by: string;
}): Promise<DbWrite> {
  const { error } = await supabase.from('teams').insert(input);
  return { error };
}

export async function deleteTeam(teamId: string): Promise<DbWrite> {
  const { error } = await supabase.from('teams').delete().eq('id', teamId);
  return { error };
}

export async function addTeamMember(input: {
  team_id: string;
  user_id: string;
  sub_role: string | null;
  sub_role_description: string | null;
}): Promise<DbWrite> {
  const { error } = await supabase.from('team_members').insert(input);
  return { error };
}

export async function removeTeamMember(teamMemberId: string): Promise<DbWrite> {
  const { error } = await supabase.from('team_members').delete().eq('id', teamMemberId);
  return { error };
}

export async function createTeamRole(name: string, createdBy: string): Promise<DbWrite> {
  const { error } = await supabase.from('team_roles').insert({ name, created_by: createdBy });
  return { error };
}

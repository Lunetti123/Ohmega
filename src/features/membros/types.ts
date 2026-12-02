import type { Team, TeamMember } from '../../types';

/** Conta da tabela `users` como a tela de equipe a enxerga. O cargo é texto livre no banco. */
export interface Membro {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  avatar_url: string | null;
  joined_project_at: string | null;
}

export type Equipe = Pick<Team, 'id' | 'name' | 'description' | 'color' | 'created_by'>;

export type MembroEquipe = Pick<
  TeamMember,
  'id' | 'team_id' | 'user_id' | 'sub_role' | 'sub_role_description'
>;

/** Cargo que cada pessoa assume dentro de uma equipe (tabela `team_roles`). */
export interface CargoEquipe {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
}

export interface NovaEquipeForm {
  name: string;
  description: string;
  color: string;
}

export interface NovoMembroEquipeForm {
  user_id: string;
  sub_role: string;
  sub_role_description: string;
}

export type AbaMembros = 'membros' | 'equipes';

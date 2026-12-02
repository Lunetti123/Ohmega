/**
 * Cargos e permissões do Ohmega, num lugar só.
 *
 * O front só decide o que mostrar. Quem barra de verdade é a RLS do banco
 * (supabase/reference/rls-policies.sql), e as listas daqui seguem as mesmas políticas.
 * Qualquer regra nova de cargo entra neste arquivo, com teste em src/test/permissions.test.ts.
 */

/** Todos os cargos, na ordem em que aparecem nas telas. */
export const ROLES = [
  'developer',
  'professora',
  'secretario',
  'admin',
  'member',
  'public',
] as const;

export type Role = (typeof ROLES)[number];

/** Nome de cada cargo para a interface. `public` é a conta que ainda espera aprovação. */
export const ROLE_LABELS: Record<Role, string> = {
  developer: 'Desenvolvedor',
  professora: 'Professora',
  secretario: 'Secretário',
  admin: 'Administrador',
  member: 'Integrante',
  public: 'Acesso pendente',
};

/** Cargos de gestão: aprovam acesso e cuidam de equipe, horas e comunicados. */
export const STAFF_ROLES: readonly Role[] = ['developer', 'admin', 'professora', 'secretario'];

/** Cargos de liderança: o secretário não os concede nem os retira de ninguém. */
export const LEADERSHIP_ROLES: readonly Role[] = ['developer', 'professora', 'admin'];

/** O que vem de `profile?.role` pode faltar; as funções abaixo tratam isso como "sem permissão". */
export type RoleInput = string | null | undefined;

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

/** Nome do cargo. Um valor desconhecido é tratado como conta pendente. */
export function getRoleLabel(role: RoleInput): string {
  return isRole(role) ? ROLE_LABELS[role] : ROLE_LABELS.public;
}

/** Developer, admin, professora ou secretário. */
export function isStaff(role: RoleInput): boolean {
  return isRole(role) && STAFF_ROLES.includes(role);
}

/** Tem acesso ao sistema: qualquer cargo, menos o `public` (pendente) e valores desconhecidos. */
export function isApproved(role: RoleInput): boolean {
  return isRole(role) && role !== 'public';
}

export function isLeadershipRole(role: RoleInput): boolean {
  return isRole(role) && LEADERSHIP_ROLES.includes(role);
}

/** Tela "Gerir Equipe": aprovar acessos e mexer em cargos e equipes. */
export function canManageMembers(role: RoleInput): boolean {
  return isStaff(role);
}

/** Tela "Gestão de Horas": horas de todos os membros. */
export function canManageHours(role: RoleInput): boolean {
  return isStaff(role);
}

/** Fixar comunicados e outras ações de gestão em "Comunicados". */
export function canManageAnnouncements(role: RoleInput): boolean {
  return isStaff(role);
}

/** Editar ou apagar evento criado por outra pessoa (o criador sempre pode). */
export function canEditAnyEvent(role: RoleInput): boolean {
  return role === 'admin' || role === 'developer';
}

/** Apagar equipe criada por outra pessoa (quem criou sempre pode). */
export function canDeleteAnyTeam(role: RoleInput): boolean {
  return role === 'professora' || role === 'developer';
}

/** Criar cargos de equipe (as funções dentro de uma equipe). */
export function canCreateTeamRoles(role: RoleInput): boolean {
  return role === 'developer' || role === 'professora' || role === 'secretario';
}

/** Administrar projeto de outra pessoa (quem criou sempre pode). */
export function canAdministerAnyProject(role: RoleInput): boolean {
  return role === 'developer' || role === 'professora';
}

/**
 * Quem pode trocar o cargo de quem. O secretário aprova e rebaixa membros comuns, mas não
 * mexe em cargos de liderança, nem para conceder nem para retirar.
 */
export function canChangeRole(
  actorRole: RoleInput,
  currentRole: RoleInput,
  newRole: RoleInput,
): boolean {
  if (!canManageMembers(actorRole)) return false;
  if (actorRole === 'secretario') {
    return !isLeadershipRole(currentRole) && !isLeadershipRole(newRole);
  }
  return true;
}

/** Cargos que `actorRole` pode escolher ao mudar o cargo de alguém. */
export function getAssignableRoles(actorRole: RoleInput): Role[] {
  if (actorRole === 'secretario') return ROLES.filter(role => !isLeadershipRole(role));
  return [...ROLES];
}

/** O mesmo par de opções que as rotas protegidas aceitam (ver RequireAuth). */
export interface AccessOptions {
  /** Barra o cargo `public`, a conta que ainda espera aprovação. */
  blockPublic?: boolean;
  /** Só estes cargos entram. */
  allowedRoles?: readonly string[];
}

/** Diz se um cargo passa pelas opções de uma rota. Sem opções, qualquer cargo passa. */
export function canAccess(role: RoleInput, options: AccessOptions = {}): boolean {
  if (options.blockPublic && !isApproved(role)) return false;
  if (options.allowedRoles && !(typeof role === 'string' && options.allowedRoles.includes(role))) {
    return false;
  }
  return true;
}

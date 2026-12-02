import { describe, it, expect } from 'vitest';
import {
  ROLES,
  ROLE_LABELS,
  STAFF_ROLES,
  LEADERSHIP_ROLES,
  isRole,
  getRoleLabel,
  isStaff,
  isApproved,
  isLeadershipRole,
  canManageMembers,
  canManageHours,
  canManageAnnouncements,
  canEditAnyEvent,
  canDeleteAnyTeam,
  canCreateTeamRoles,
  canAdministerAnyProject,
  canChangeRole,
  getAssignableRoles,
  canAccess,
  type Role,
} from '../lib/permissions';

/** Todos os cargos que contam como "sem permissão" para qualquer função. */
const INVALID_ROLES = [undefined, null, '', 'visitante'];

function rolesWhere(check: (role: Role) => boolean): Role[] {
  return ROLES.filter(check);
}

describe('ROLES e ROLE_LABELS', () => {
  it('lista os seis cargos, com o pendente por último', () => {
    expect([...ROLES]).toEqual([
      'developer',
      'professora',
      'secretario',
      'admin',
      'member',
      'public',
    ]);
  });

  it('dá um nome para cada cargo', () => {
    for (const role of ROLES) {
      expect(ROLE_LABELS[role]).toBeTruthy();
    }
  });

  it('chama o cargo public de "Acesso pendente"', () => {
    expect(ROLE_LABELS.public).toBe('Acesso pendente');
  });

  it('não confunde professora e secretário com conta pendente (bug do Dashboard)', () => {
    expect(getRoleLabel('professora')).toBe('Professora');
    expect(getRoleLabel('secretario')).toBe('Secretário');
    expect(getRoleLabel('professora')).not.toBe(ROLE_LABELS.public);
    expect(getRoleLabel('secretario')).not.toBe(ROLE_LABELS.public);
  });

  it('trata cargo desconhecido ou ausente como acesso pendente', () => {
    for (const role of INVALID_ROLES) {
      expect(getRoleLabel(role)).toBe('Acesso pendente');
    }
  });
});

describe('isRole', () => {
  it('reconhece os cargos válidos e recusa o resto', () => {
    for (const role of ROLES) expect(isRole(role)).toBe(true);
    for (const role of INVALID_ROLES) expect(isRole(role)).toBe(false);
    expect(isRole(42)).toBe(false);
    expect(isRole('constructor')).toBe(false);
  });
});

describe('isStaff, isApproved e isLeadershipRole', () => {
  it('equipe de gestão: developer, admin, professora e secretário', () => {
    expect(rolesWhere(isStaff).sort()).toEqual(['admin', 'developer', 'professora', 'secretario']);
    expect([...STAFF_ROLES].sort()).toEqual(['admin', 'developer', 'professora', 'secretario']);
  });

  it('aprovado é todo cargo menos o pendente', () => {
    expect(rolesWhere(isApproved)).toEqual([
      'developer',
      'professora',
      'secretario',
      'admin',
      'member',
    ]);
    expect(isApproved('public')).toBe(false);
  });

  it('liderança: developer, professora e admin', () => {
    expect(rolesWhere(isLeadershipRole).sort()).toEqual(['admin', 'developer', 'professora']);
    expect([...LEADERSHIP_ROLES].sort()).toEqual(['admin', 'developer', 'professora']);
    expect(isLeadershipRole('secretario')).toBe(false);
  });

  it('cargo ausente ou desconhecido não tem permissão nenhuma', () => {
    for (const role of INVALID_ROLES) {
      expect(isStaff(role)).toBe(false);
      expect(isApproved(role)).toBe(false);
      expect(isLeadershipRole(role)).toBe(false);
    }
  });
});

describe('permissões da equipe de gestão', () => {
  it('Gerir Equipe, Gestão de Horas e Comunicados são da equipe de gestão', () => {
    for (const role of ROLES) {
      const staff = isStaff(role);
      expect(canManageMembers(role)).toBe(staff);
      expect(canManageHours(role)).toBe(staff);
      expect(canManageAnnouncements(role)).toBe(staff);
    }
  });

  it('integrante e conta pendente não gerem equipe, horas nem comunicados', () => {
    for (const role of ['member', 'public']) {
      expect(canManageMembers(role)).toBe(false);
      expect(canManageHours(role)).toBe(false);
      expect(canManageAnnouncements(role)).toBe(false);
    }
  });

  it('só admin e developer editam qualquer evento', () => {
    expect(rolesWhere(canEditAnyEvent).sort()).toEqual(['admin', 'developer']);
  });

  it('só professora e developer apagam qualquer equipe', () => {
    expect(rolesWhere(canDeleteAnyTeam).sort()).toEqual(['developer', 'professora']);
  });

  it('developer, professora e secretário criam cargos de equipe', () => {
    expect(rolesWhere(canCreateTeamRoles).sort()).toEqual([
      'developer',
      'professora',
      'secretario',
    ]);
  });

  it('só developer e professora administram projeto de outra pessoa', () => {
    expect(rolesWhere(canAdministerAnyProject).sort()).toEqual(['developer', 'professora']);
  });

  it('cargo ausente ou desconhecido não faz nada disso', () => {
    for (const role of INVALID_ROLES) {
      expect(canManageMembers(role)).toBe(false);
      expect(canEditAnyEvent(role)).toBe(false);
      expect(canDeleteAnyTeam(role)).toBe(false);
      expect(canCreateTeamRoles(role)).toBe(false);
      expect(canAdministerAnyProject(role)).toBe(false);
    }
  });
});

describe('canChangeRole e getAssignableRoles', () => {
  it('o secretário aprova e rebaixa membros comuns', () => {
    expect(canChangeRole('secretario', 'public', 'member')).toBe(true);
    expect(canChangeRole('secretario', 'member', 'public')).toBe(true);
  });

  it('o secretário não concede cargo de liderança', () => {
    for (const lider of LEADERSHIP_ROLES) {
      expect(canChangeRole('secretario', 'member', lider)).toBe(false);
    }
  });

  it('o secretário não retira cargo de liderança de ninguém', () => {
    for (const lider of LEADERSHIP_ROLES) {
      expect(canChangeRole('secretario', lider, 'member')).toBe(false);
      expect(canChangeRole('secretario', lider, 'public')).toBe(false);
    }
  });

  it('admin, developer e professora mexem em qualquer cargo', () => {
    for (const actor of ['admin', 'developer', 'professora']) {
      for (const from of ROLES) {
        for (const to of ROLES) {
          expect(canChangeRole(actor, from, to)).toBe(true);
        }
      }
    }
  });

  it('quem não é da gestão não troca cargo de ninguém', () => {
    for (const actor of ['member', 'public', ...INVALID_ROLES]) {
      expect(canChangeRole(actor, 'public', 'member')).toBe(false);
    }
  });

  it('o secretário só enxerga cargos sem liderança na lista de escolha', () => {
    expect(getAssignableRoles('secretario')).toEqual(['secretario', 'member', 'public']);
  });

  it('os demais enxergam todos os cargos', () => {
    for (const actor of ['admin', 'developer', 'professora']) {
      expect(getAssignableRoles(actor)).toEqual([...ROLES]);
    }
  });

  it('devolve uma cópia: mexer no resultado não altera ROLES', () => {
    const lista = getAssignableRoles('admin');
    lista.pop();
    expect(ROLES).toHaveLength(6);
  });
});

describe('canAccess', () => {
  it('sem opções, qualquer cargo passa (rota só para quem está logado)', () => {
    for (const role of ROLES) expect(canAccess(role)).toBe(true);
    expect(canAccess('public', {})).toBe(true);
  });

  it('blockPublic barra a conta pendente e libera o resto', () => {
    expect(canAccess('public', { blockPublic: true })).toBe(false);
    for (const role of ROLES.filter(r => r !== 'public')) {
      expect(canAccess(role, { blockPublic: true })).toBe(true);
    }
  });

  it('blockPublic barra cargo ausente ou desconhecido', () => {
    for (const role of INVALID_ROLES) {
      expect(canAccess(role, { blockPublic: true })).toBe(false);
    }
  });

  it('allowedRoles deixa passar só os cargos da lista', () => {
    const options = { allowedRoles: STAFF_ROLES };
    for (const role of ROLES) {
      expect(canAccess(role, options)).toBe(isStaff(role));
    }
    expect(canAccess(undefined, options)).toBe(false);
    expect(canAccess(null, options)).toBe(false);
  });

  it('as duas opções valem juntas', () => {
    expect(canAccess('member', { blockPublic: true, allowedRoles: ['member'] })).toBe(true);
    expect(canAccess('member', { blockPublic: true, allowedRoles: ['admin'] })).toBe(false);
    expect(canAccess('public', { blockPublic: true, allowedRoles: ['public'] })).toBe(false);
  });
});

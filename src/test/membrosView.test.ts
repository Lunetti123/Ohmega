import { describe, it, expect } from 'vitest';
import type { Equipe, Membro, MembroEquipe } from '../features/membros/types';
import {
  ROLE_OPTIONS,
  computeStats,
  filterMembers,
  getExportRoleLabel,
  getMemberTeams,
  getRoleCfg,
  groupByTeam,
  parseDbDate,
} from '../features/membros/view';

function membro(overrides: Partial<Membro> & { id: string }): Membro {
  return {
    name: 'Sem Nome',
    email: null,
    role: 'member',
    avatar_url: null,
    joined_project_at: null,
    ...overrides,
  };
}

const MEMBROS: Membro[] = [
  membro({ id: '1', name: 'Ana Souza', email: 'ana@ohmega.dev', role: 'member' }),
  membro({ id: '2', name: 'Bruno Lima', email: 'bruno@ufmt.br', role: 'admin' }),
  membro({ id: '3', name: 'Carla', email: 'carla@ohmega.dev', role: 'public' }),
  membro({ id: '4', name: null, email: null, role: 'public' }),
];

describe('getRoleCfg', () => {
  it('devolve o nome e a cor do cargo', () => {
    expect(getRoleCfg('admin').label).toBe('Administrador');
    expect(getRoleCfg('member').label).toBe('Integrante');
  });

  it('trata cargo desconhecido ou vazio como conta pendente', () => {
    expect(getRoleCfg('chefe').key).toBe('public');
    expect(getRoleCfg(null).label).toBe('Acesso pendente');
  });

  it('lista todos os cargos de permissions.ts, cada um com cor', () => {
    expect(ROLE_OPTIONS.map(option => option.key)).toEqual([
      'developer',
      'professora',
      'secretario',
      'admin',
      'member',
      'public',
    ]);
    expect(ROLE_OPTIONS.every(option => option.color.length > 0)).toBe(true);
  });
});

describe('getExportRoleLabel', () => {
  it('usa o nome do cargo e deixa o valor desconhecido como veio do banco', () => {
    expect(getExportRoleLabel('professora')).toBe('Professora');
    expect(getExportRoleLabel('chefe')).toBe('chefe');
    expect(getExportRoleLabel(null)).toBe('');
  });
});

describe('filterMembers', () => {
  it('sem busca e com "all" devolve todo mundo', () => {
    expect(filterMembers(MEMBROS, '', 'all')).toHaveLength(4);
  });

  it('busca por nome ou e-mail sem diferenciar maiúsculas', () => {
    expect(filterMembers(MEMBROS, 'ANA', 'all').map(m => m.id)).toEqual(['1']);
    expect(filterMembers(MEMBROS, 'ufmt', 'all').map(m => m.id)).toEqual(['2']);
  });

  it('conta sem nome nem e-mail só aparece quando não há busca', () => {
    expect(filterMembers(MEMBROS, 'qualquer', 'all').map(m => m.id)).toEqual([]);
    expect(filterMembers(MEMBROS, '', 'public').map(m => m.id)).toEqual(['3', '4']);
  });

  it('combina busca e cargo', () => {
    expect(filterMembers(MEMBROS, 'carla', 'public').map(m => m.id)).toEqual(['3']);
    expect(filterMembers(MEMBROS, 'carla', 'admin')).toEqual([]);
  });
});

describe('computeStats', () => {
  it('conta ativos (todo cargo menos "public"), pendentes e equipes', () => {
    expect(computeStats(MEMBROS, 3)).toEqual({ total: 4, active: 2, pending: 2, teams: 3 });
  });

  it('lista vazia zera tudo', () => {
    expect(computeStats([], 0)).toEqual({ total: 0, active: 0, pending: 0, teams: 0 });
  });
});

describe('groupByTeam e getMemberTeams', () => {
  const linhas: MembroEquipe[] = [
    { id: 'a', team_id: 't1', user_id: '1', sub_role: null, sub_role_description: null },
    { id: 'b', team_id: 't1', user_id: '2', sub_role: 'Líder', sub_role_description: null },
    { id: 'c', team_id: 't2', user_id: '1', sub_role: null, sub_role_description: null },
  ];
  const equipes: Equipe[] = [
    { id: 't1', name: 'Powertrain', description: null, color: '#3B82F6', created_by: '1' },
    { id: 't2', name: 'Eletrônica', description: null, color: '#8B5CF6', created_by: '1' },
    { id: 't3', name: 'Vazia', description: null, color: '#EF4444', created_by: '2' },
  ];

  it('agrupa as linhas pelo id da equipe, mantendo a ordem', () => {
    const grouped = groupByTeam(linhas);
    expect(Object.keys(grouped)).toEqual(['t1', 't2']);
    expect(grouped.t1.map(row => row.id)).toEqual(['a', 'b']);
  });

  it('devolve as equipes de uma pessoa na ordem das equipes', () => {
    const grouped = groupByTeam(linhas);
    expect(getMemberTeams('1', equipes, grouped).map(team => team.name)).toEqual([
      'Powertrain',
      'Eletrônica',
    ]);
    expect(getMemberTeams('2', equipes, grouped).map(team => team.name)).toEqual(['Powertrain']);
    expect(getMemberTeams('9', equipes, grouped)).toEqual([]);
  });
});

describe('parseDbDate', () => {
  it('lê a data do banco como dia local, sem voltar um dia por causa do fuso', () => {
    const date = parseDbDate('2026-03-01');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(1);
  });
});

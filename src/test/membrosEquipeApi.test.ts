import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import {
  addTeamMember,
  createTeam,
  createTeamRole,
  deleteTeam,
  fetchDadosEquipe,
  removeTeamMember,
} from '../features/membros/api';

describe('fetchDadosEquipe', () => {
  beforeEach(() => fakeSupabase.reset());

  it('consulta as quatro tabelas com colunas explícitas (nada de select *)', async () => {
    fakeSupabase.setTable('users', { data: [{ id: 'u1' }] });
    fakeSupabase.setTable('teams', { data: [{ id: 't1' }] });
    fakeSupabase.setTable('team_members', { data: [{ id: 'tm1' }] });
    fakeSupabase.setTable('team_roles', { data: [{ id: 'r1' }] });

    const data = await fetchDadosEquipe();

    expect(data).toEqual({
      members: [{ id: 'u1' }],
      teams: [{ id: 't1' }],
      teamMembers: [{ id: 'tm1' }],
      teamRoles: [{ id: 'r1' }],
    });
    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects.map(call => call.table).sort()).toEqual([
      'team_members',
      'team_roles',
      'teams',
      'users',
    ]);
    for (const call of selects) {
      expect(call.columns).toBeTruthy();
      expect(call.columns).not.toContain('*');
    }
    const users = fakeSupabase.callsTo('users')[0];
    expect(users.columns).toBe('id, name, email, role, avatar_url, joined_project_at');
    expect(users.filters).toContainEqual(['limit', 200]);
  });

  it('devolve null na lista cuja consulta falhou, sem derrubar as outras', async () => {
    fakeSupabase.setTable('users', { data: [{ id: 'u1' }] });
    fakeSupabase.setTable('teams', { data: null, error: { message: 'falhou' } });

    const data = await fetchDadosEquipe();

    expect(data.members).toEqual([{ id: 'u1' }]);
    expect(data.teams).toBeNull();
  });
});

describe('escritas de equipe', () => {
  beforeEach(() => fakeSupabase.reset());

  it('createTeam grava a equipe e devolve o erro do banco', async () => {
    const input = { name: 'Powertrain', description: null, color: '#3B82F6', created_by: 'u1' };
    expect(await createTeam(input)).toEqual({ error: null });
    expect(fakeSupabase.callsTo('teams', 'insert')[0].payload).toEqual(input);

    fakeSupabase.setTable('teams', { error: { message: 'duplicada' } });
    expect(await createTeam(input)).toEqual({ error: { message: 'duplicada' } });
  });

  it('deleteTeam e removeTeamMember apagam pela chave', async () => {
    await deleteTeam('t1');
    await removeTeamMember('tm1');

    expect(fakeSupabase.callsTo('teams', 'delete')[0].filters).toContainEqual(['eq', 'id', 't1']);
    expect(fakeSupabase.callsTo('team_members', 'delete')[0].filters).toContainEqual([
      'eq',
      'id',
      'tm1',
    ]);
  });

  it('addTeamMember e createTeamRole gravam o corpo recebido', async () => {
    const member = { team_id: 't1', user_id: 'u2', sub_role: 'Líder', sub_role_description: null };
    await addTeamMember(member);
    await createTeamRole('Programador', 'u1');

    expect(fakeSupabase.callsTo('team_members', 'insert')[0].payload).toEqual(member);
    expect(fakeSupabase.callsTo('team_roles', 'insert')[0].payload).toEqual({
      name: 'Programador',
      created_by: 'u1',
    });
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import {
  createProject,
  createProjectEvents,
  deleteProject,
  fetchDadosProjetos,
  updateProject,
} from '../features/projetos/api';

const CAMPOS = {
  title: 'Carro',
  description: null,
  type: 'projeto',
  status: 'ativo',
  priority: 'media',
  start_date: null,
  end_date: null,
  estimated_hours: null,
  cover_color: '#3B82F6',
  reviewer_id: null,
  reviewer_name: null,
};

describe('api de projetos', () => {
  beforeEach(() => fakeSupabase.reset());

  it('fetchDadosProjetos consulta as quatro tabelas, só com as colunas usadas', async () => {
    fakeSupabase.setTable('projects', { data: [{ id: 'p1' }] });
    fakeSupabase.setTable('project_tasks', { data: [{ project_id: 'p1', status: 'concluida' }] });
    fakeSupabase.setTable('project_members', { data: [{ project_id: 'p1' }] });
    fakeSupabase.setTable('users', { data: [{ id: 'u1', name: 'Ana', role: 'member' }] });

    const data = await fetchDadosProjetos();

    expect(data).toEqual({
      projects: [{ id: 'p1' }],
      tasks: [{ project_id: 'p1', status: 'concluida' }],
      members: [{ project_id: 'p1' }],
      users: [{ id: 'u1', name: 'Ana', role: 'member' }],
    });
    for (const call of fakeSupabase.calls) {
      expect(call.columns).toBeTruthy();
      expect(call.columns).not.toContain('*');
    }
    const projetos = fakeSupabase.callsTo('projects')[0];
    expect(projetos.columns).toContain('cover_color');
    expect(projetos.filters).toEqual([
      ['order', 'created_at', { ascending: false }],
      ['limit', 100],
    ]);
    // Só contas aprovadas podem ser revisor
    expect(fakeSupabase.callsTo('users')[0].filters).toEqual([['neq', 'role', 'public']]);
  });

  it('devolve null na lista cuja consulta falhou, sem derrubar as outras', async () => {
    fakeSupabase.setTable('projects', { data: null, error: { message: 'falhou' } });
    fakeSupabase.setTable('users', { data: [{ id: 'u1' }] });

    const data = await fetchDadosProjetos();

    expect(data.projects).toBeNull();
    expect(data.users).toEqual([{ id: 'u1' }]);
  });

  it('createProject grava e devolve só o id do projeto criado', async () => {
    fakeSupabase.setTable('projects', call =>
      call.op === 'insert' ? { data: { id: 'novo' } } : {},
    );
    const fields = { ...CAMPOS, created_by: 'u1', created_by_name: 'Lucas' };

    const { data, error } = await createProject(fields);

    expect(data).toEqual({ id: 'novo' });
    expect(error).toBeNull();
    const call = fakeSupabase.callsTo('projects', 'insert')[0];
    expect(call.payload).toEqual(fields);
    expect(call.columns).toBe('id');
  });

  it('updateProject e deleteProject agem só no projeto certo', async () => {
    await updateProject('p1', CAMPOS);
    await deleteProject('p2');

    const update = fakeSupabase.callsTo('projects', 'update')[0];
    expect(update.payload).toEqual(CAMPOS);
    expect(update.filters).toEqual([['eq', 'id', 'p1']]);
    expect(fakeSupabase.callsTo('projects', 'delete')[0].filters).toEqual([['eq', 'id', 'p2']]);
  });

  it('createProjectEvents grava todos os eventos de uma vez na agenda', async () => {
    const eventos = [
      {
        title: 'Carro',
        description: 'Prazo: Carro',
        event_date: '2026-12-10',
        event_type: 'entrega_projeto' as const,
        priority: 'alta',
        status: 'pendente' as const,
        created_by: 'u1',
        created_by_name: 'Lucas',
        recurrence_type: 'none' as const,
      },
    ];

    expect(await createProjectEvents(eventos)).toEqual({ error: null });
    expect(fakeSupabase.callsTo('events', 'insert')[0].payload).toEqual(eventos);
  });
});

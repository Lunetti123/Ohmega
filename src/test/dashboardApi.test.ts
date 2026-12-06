import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import { fetchDadosDashboard, subscribeToAuditFeed } from '../features/dashboard/api';

describe('api do dashboard', () => {
  beforeEach(() => {
    fakeSupabase.reset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T15:30:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('consulta as tabelas do painel só com as colunas usadas e devolve cada parte', async () => {
    fakeSupabase.setTable('events', { data: [{ id: 'e1' }] });
    fakeSupabase.setTable('event_members', call =>
      call.filters.some(f => f[0] === 'eq' && f[1] === 'user_id')
        ? { data: [{ event_id: 'e1', completed: false }] }
        : {
            data: [
              { event_id: 'e1', completed: true },
              { event_id: 'e1', completed: false },
            ],
          },
    );
    fakeSupabase.setTable('audit_log', call => {
      if (call.columns === 'created_at') return { data: [{ created_at: 'x' }] };
      if (call.columns === 'user_name, action, details') return { data: [{ user_name: 'Ana' }] };
      return { data: [{ id: 'a1' }] };
    });
    fakeSupabase.setTable('projects', call =>
      call.columns === 'id' ? { data: [{ id: 'p1' }] } : { data: [{ id: 'p1', title: 'Carro' }] },
    );
    fakeSupabase.setTable('project_tasks', { data: [{ id: 't1' }] });

    const data = await fetchDadosDashboard('u1');

    expect(data).toEqual({
      events: [{ id: 'e1' }],
      allEventMembers: [
        { event_id: 'e1', completed: true },
        { event_id: 'e1', completed: false },
      ],
      myEventMembers: [{ event_id: 'e1', completed: false }],
      auditLogs: [{ id: 'a1' }],
      activeProjects: [{ id: 'p1' }],
      tasks: [{ id: 't1' }],
      projects: [{ id: 'p1', title: 'Carro' }],
      todayLogs: [{ user_name: 'Ana' }],
      twoWeeks: [{ created_at: 'x' }],
    });
    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects).toHaveLength(9);
    for (const call of selects) {
      expect(call.columns).toBeTruthy();
      expect(call.columns).not.toBe('*');
      expect(call.columns).not.toContain('*,');
    }
  });

  it('os filtros de cada consulta', async () => {
    await fetchDadosDashboard('u1');

    const eventos = fakeSupabase.callsTo('events')[0];
    expect(eventos.columns).toContain('recurrence_end_date');
    expect(eventos.filters).toEqual([['order', 'event_date', { ascending: true }]]);

    const [todas, minhas] = fakeSupabase.callsTo('event_members');
    expect(todas.columns).toBe('event_id, completed');
    expect(todas.filters).toEqual([]);
    expect(minhas.filters).toEqual([['eq', 'user_id', 'u1']]);

    const tarefas = fakeSupabase.callsTo('project_tasks')[0];
    expect(tarefas.columns).toContain('projects(title)');
    expect(tarefas.filters).toEqual([
      ['neq', 'status', 'concluida'],
      ['order', 'created_at', { ascending: false }],
    ]);

    const logs = fakeSupabase.callsTo('audit_log');
    const feed = logs.find(call => call.columns === 'id, user_name, action, details, created_at');
    expect(feed?.filters).toEqual([
      ['order', 'created_at', { ascending: false }],
      ['limit', 10],
    ]);
    const hoje = logs.find(call => call.columns === 'user_name, action, details');
    expect(hoje?.filters).toEqual([
      ['gte', 'created_at', new Date('2026-12-02T00:00:00Z').toISOString()],
      ['order', 'created_at', { ascending: false }],
      ['limit', 30],
    ]);
    // As ações da pessoa nas últimas duas semanas (14 dias antes de agora)
    const semanas = logs.find(call => call.columns === 'created_at');
    expect(semanas?.filters).toEqual([
      ['eq', 'user_id', 'u1'],
      ['gte', 'created_at', new Date('2026-11-18T15:30:00Z').toISOString()],
    ]);

    const projetos = fakeSupabase.callsTo('projects');
    expect(projetos.find(call => call.columns === 'id')?.filters).toEqual([
      ['eq', 'status', 'ativo'],
    ]);
  });

  it('uma consulta que falha vira null só naquela parte', async () => {
    fakeSupabase.setTable('events', { data: null, error: { message: 'falhou' } });
    fakeSupabase.setTable('project_tasks', { data: [] });

    const data = await fetchDadosDashboard('u1');

    expect(data.events).toBeNull();
    expect(data.tasks).toEqual([]);
  });

  it('subscribeToAuditFeed repassa cada ação nova e cancela ao sair', () => {
    const onInsert = vi.fn();

    const unsubscribe = subscribeToAuditFeed(onInsert);
    expect(fakeSupabase.activeSubscriptions).toBe(1);
    fakeSupabase.emitRealtime('INSERT', 'audit_log', { new: { id: 'a9', action: 'Criou evento' } });
    fakeSupabase.emitRealtime('UPDATE', 'audit_log', { new: { id: 'a9' } });

    expect(onInsert).toHaveBeenCalledTimes(1);
    expect(onInsert).toHaveBeenCalledWith({ id: 'a9', action: 'Criou evento' });
    unsubscribe();
    expect(fakeSupabase.activeSubscriptions).toBe(0);
  });
});

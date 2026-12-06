import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import {
  addEventMembers,
  createEvent,
  deleteEvent,
  deleteEventMembers,
  fetchDadosAgenda,
  updateEvent,
  updateEventMember,
  updateEventStatus,
} from '../features/agenda/api';

const CAMPOS = {
  title: 'Reunião',
  description: null,
  event_date: '2026-12-10',
  start_time: null,
  end_time: null,
  event_type: 'reuniao',
  custom_emoji: null,
  custom_color: null,
  recurrence_type: 'none',
  recurrence_end_date: null,
  location: null,
  priority: 'media',
  status: 'pendente',
  notify_1week: false,
  notify_1day: false,
};

describe('api da agenda', () => {
  beforeEach(() => fakeSupabase.reset());

  it('fetchDadosAgenda consulta as quatro tabelas só com as colunas usadas', async () => {
    fakeSupabase.setTable('events', { data: [{ id: 'e1' }] });
    fakeSupabase.setTable('users', { data: [{ id: 'u1' }] });
    fakeSupabase.setTable('event_members', { data: [{ id: 'm1' }] });
    fakeSupabase.setTable('projects', { data: [{ id: 'p1' }] });

    const data = await fetchDadosAgenda();

    expect(data).toEqual({
      events: [{ id: 'e1' }],
      users: [{ id: 'u1' }],
      eventMembers: [{ id: 'm1' }],
      projects: [{ id: 'p1' }],
    });
    for (const call of fakeSupabase.calls) {
      expect(call.columns).toBeTruthy();
      expect(call.columns).not.toContain('*');
    }
    expect(fakeSupabase.callsTo('events')[0].filters).toEqual([
      ['order', 'event_date', { ascending: true }],
      ['limit', 300],
    ]);
    expect(fakeSupabase.callsTo('event_members')[0].columns).toBe(
      'id, event_id, user_id, completed',
    );
    // Só projetos que têm data final viram evento na agenda
    expect(fakeSupabase.callsTo('projects')[0].filters).toEqual([['not', 'end_date', 'is', null]]);
  });

  it('uma consulta que falha vira null só naquela lista', async () => {
    fakeSupabase.setTable('events', { data: null, error: { message: 'falhou' } });
    fakeSupabase.setTable('users', { data: [{ id: 'u1' }] });

    const data = await fetchDadosAgenda();

    expect(data.events).toBeNull();
    expect(data.users).toEqual([{ id: 'u1' }]);
  });

  it('createEvent grava e devolve só o id', async () => {
    fakeSupabase.setTable('events', call => (call.op === 'insert' ? { data: { id: 'novo' } } : {}));
    const fields = { ...CAMPOS, created_by: 'u1', created_by_name: 'Ana' };

    const { data, error } = await createEvent(fields);

    expect(data).toEqual({ id: 'novo' });
    expect(error).toBeNull();
    const call = fakeSupabase.callsTo('events', 'insert')[0];
    expect(call.payload).toEqual(fields);
    expect(call.columns).toBe('id');
  });

  it('updateEvent, updateEventStatus e deleteEvent agem só no evento certo', async () => {
    await updateEvent('e1', CAMPOS);
    await updateEventStatus('e2', 'concluido');
    await deleteEvent('e3');

    const updates = fakeSupabase.callsTo('events', 'update');
    expect(updates[0].payload).toEqual(CAMPOS);
    expect(updates[0].filters).toEqual([['eq', 'id', 'e1']]);
    expect(updates[1].payload).toEqual({ status: 'concluido' });
    expect(updates[1].filters).toEqual([['eq', 'id', 'e2']]);
    expect(fakeSupabase.callsTo('events', 'delete')[0].filters).toEqual([['eq', 'id', 'e3']]);
  });

  it('as marcas: marcar várias pessoas de uma vez, apagar todas de um evento e concluir a de uma pessoa', async () => {
    await addEventMembers('e1', ['u1', 'u2']);
    await deleteEventMembers('e1');
    await updateEventMember('m1', {
      completed: true,
      completed_at: '2026-12-02T12:00:00.000Z',
      completed_by_name: 'Ana',
    });

    expect(fakeSupabase.callsTo('event_members', 'insert')[0].payload).toEqual([
      { event_id: 'e1', user_id: 'u1' },
      { event_id: 'e1', user_id: 'u2' },
    ]);
    expect(fakeSupabase.callsTo('event_members', 'delete')[0].filters).toEqual([
      ['eq', 'event_id', 'e1'],
    ]);
    const update = fakeSupabase.callsTo('event_members', 'update')[0];
    expect(update.payload).toEqual({
      completed: true,
      completed_at: '2026-12-02T12:00:00.000Z',
      completed_by_name: 'Ana',
    });
    expect(update.filters).toEqual([['eq', 'id', 'm1']]);
  });
});

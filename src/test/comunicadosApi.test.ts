import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import {
  PAGE_SIZE,
  createComunicado,
  deleteComunicado,
  listComunicados,
  listEmailRecipients,
  listMoreComunicados,
  setComunicadoPinned,
  subscribeToComunicados,
} from '../features/comunicados/api';

const COLUNAS = 'id, title, body, type, is_pinned, created_by, created_by_name, created_at';

describe('api de comunicados', () => {
  beforeEach(() => fakeSupabase.reset());

  it('a primeira página traz 50 itens, fixados primeiro, com colunas explícitas', async () => {
    fakeSupabase.setTable('comunicados', { data: [{ id: 'c1' }] });

    const { data, error } = await listComunicados();

    expect(data).toEqual([{ id: 'c1' }]);
    expect(error).toBeNull();
    const call = fakeSupabase.callsTo('comunicados')[0];
    expect(call.columns).toBe(COLUNAS);
    expect(call.filters).toEqual([
      ['order', 'is_pinned', { ascending: false }],
      ['order', 'created_at', { ascending: false }],
      ['limit', PAGE_SIZE],
    ]);
  });

  it('a página seguinte começa depois do que a tela já tem', async () => {
    await listMoreComunicados(50);

    const call = fakeSupabase.callsTo('comunicados')[0];
    expect(call.columns).toBe(COLUNAS);
    expect(call.filters).toContainEqual(['range', 50, 99]);
  });

  it('devolve o erro do banco junto, sem jogar exceção', async () => {
    fakeSupabase.setTable('comunicados', { data: null, error: { message: 'sem tabela' } });

    expect(await listComunicados()).toEqual({ data: null, error: { message: 'sem tabela' } });
  });

  it('createComunicado, deleteComunicado e setComunicadoPinned gravam o esperado', async () => {
    const input = {
      title: 'Reunião',
      body: null,
      type: 'aviso',
      is_pinned: true,
      created_by: 'u1',
      created_by_name: 'Ana',
    };
    expect(await createComunicado(input)).toEqual({ error: null });
    await deleteComunicado('c1');
    await setComunicadoPinned('c2', true);

    expect(fakeSupabase.callsTo('comunicados', 'insert')[0].payload).toEqual(input);
    expect(fakeSupabase.callsTo('comunicados', 'delete')[0].filters).toContainEqual([
      'eq',
      'id',
      'c1',
    ]);
    const update = fakeSupabase.callsTo('comunicados', 'update')[0];
    expect(update.payload).toEqual({ is_pinned: true });
    expect(update.filters).toContainEqual(['eq', 'id', 'c2']);
  });

  it('os destinatários do e-mail são quem pediu aviso, menos quem publicou', async () => {
    fakeSupabase.setTable('users', { data: [{ id: 'u2', name: 'Bia', email: 'bia@ohmega.dev' }] });

    const { data } = await listEmailRecipients('u1');

    expect(data).toEqual([{ id: 'u2', name: 'Bia', email: 'bia@ohmega.dev' }]);
    const call = fakeSupabase.callsTo('users')[0];
    expect(call.columns).toBe('id, name, email');
    expect(call.filters).toEqual([
      ['eq', 'notif_email', true],
      ['neq', 'id', 'u1'],
    ]);
  });

  it('subscribeToComunicados repassa novos, apagados e editados e cancela ao sair', () => {
    const handlers = { onInsert: vi.fn(), onDelete: vi.fn(), onUpdate: vi.fn() };

    const unsubscribe = subscribeToComunicados(handlers);
    expect(fakeSupabase.activeSubscriptions).toBe(3);

    fakeSupabase.emitRealtime('INSERT', 'comunicados', { new: { id: 'c9', title: 'Novo' } });
    fakeSupabase.emitRealtime('DELETE', 'comunicados', { old: { id: 'c1' } });
    fakeSupabase.emitRealtime('UPDATE', 'comunicados', { new: { id: 'c2' } });

    expect(handlers.onInsert).toHaveBeenCalledWith({ id: 'c9', title: 'Novo' });
    expect(handlers.onDelete).toHaveBeenCalledWith('c1');
    expect(handlers.onUpdate).toHaveBeenCalledTimes(1);

    unsubscribe();
    expect(fakeSupabase.activeSubscriptions).toBe(0);
  });
});

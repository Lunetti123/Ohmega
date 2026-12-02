import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import {
  createItem,
  deleteItem,
  listItems,
  logLoan,
  setItemLoanState,
  updateItem,
  uploadItemPhoto,
} from '../features/almoxarifado/api';

const COLUNAS =
  'id, name, description, quantity, location, state, photo_url, borrowed_by, created_at, updated_at';

describe('api do almoxarifado', () => {
  beforeEach(() => fakeSupabase.reset());

  it('lista os itens do mais novo para o mais antigo, com colunas explícitas', async () => {
    fakeSupabase.setTable('inventory_items', { data: [{ id: 'i1' }] });

    const { data, error } = await listItems();

    expect(data).toEqual([{ id: 'i1' }]);
    expect(error).toBeNull();
    const call = fakeSupabase.callsTo('inventory_items')[0];
    expect(call.columns).toBe(COLUNAS);
    expect(call.filters).toEqual([['order', 'created_at', { ascending: false }]]);
  });

  it('devolve o erro do banco junto, sem jogar exceção', async () => {
    fakeSupabase.setTable('inventory_items', { data: null, error: { message: 'sem tabela' } });

    expect(await listItems()).toEqual({ data: null, error: { message: 'sem tabela' } });
  });

  it('createItem grava e devolve a linha criada com as mesmas colunas da lista', async () => {
    fakeSupabase.setTable('inventory_items', call =>
      call.op === 'insert' ? { data: { id: 'novo' } } : {},
    );
    const fields = {
      name: 'Osciloscópio',
      description: null,
      quantity: 1,
      location: 'Bancada',
      state: 'disponivel',
      photo_url: null,
      created_by: 'u1',
    };

    const { data } = await createItem(fields);

    expect(data).toEqual({ id: 'novo' });
    const call = fakeSupabase.callsTo('inventory_items', 'insert')[0];
    expect(call.payload).toEqual(fields);
    expect(call.columns).toBe(COLUNAS);
  });

  it('updateItem e deleteItem agem só no item certo', async () => {
    const fields = {
      name: 'Multímetro',
      description: 'Fluke',
      quantity: 3,
      location: null,
      state: 'em_uso',
      photo_url: null,
      updated_at: '2026-12-02T12:00:00.000Z',
    };
    await updateItem('i1', fields);
    await deleteItem('i2');

    const update = fakeSupabase.callsTo('inventory_items', 'update')[0];
    expect(update.payload).toEqual(fields);
    expect(update.filters).toContainEqual(['eq', 'id', 'i1']);
    expect(fakeSupabase.callsTo('inventory_items', 'delete')[0].filters).toContainEqual([
      'eq',
      'id',
      'i2',
    ]);
  });

  it('empréstimo: muda o estado do item e registra no histórico', async () => {
    await setItemLoanState('i1', {
      state: 'em_uso',
      borrowed_by: 'u1',
      borrowed_at: '2026-12-02T12:00:00.000Z',
    });
    await logLoan({ item_id: 'i1', user_id: 'u1', user_name: 'Lucas', action: 'emprestimo' });

    expect(fakeSupabase.callsTo('inventory_items', 'update')[0].payload).toEqual({
      state: 'em_uso',
      borrowed_by: 'u1',
      borrowed_at: '2026-12-02T12:00:00.000Z',
    });
    expect(fakeSupabase.callsTo('inventory_loans', 'insert')[0].payload).toEqual({
      item_id: 'i1',
      user_id: 'u1',
      user_name: 'Lucas',
      action: 'emprestimo',
    });
  });

  describe('uploadItemPhoto', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-02T12:00:00Z'));
    });
    afterEach(() => vi.useRealTimers());

    it('envia para project-files/inventory com a extensão do arquivo e devolve o endereço público', async () => {
      const file = new File(['x'], 'foto do item.PNG', { type: 'image/png' });

      const result = await uploadItemPhoto(file);

      const path = `inventory/${Date.now()}.PNG`;
      expect(fakeSupabase.uploads).toEqual([{ bucket: 'project-files', path, file }]);
      expect(result).toEqual({
        publicUrl: `https://arquivos.test/project-files/${path}`,
        error: null,
      });
    });

    it('falha no envio: devolve o erro e nenhum endereço', async () => {
      fakeSupabase.failUploadsWith({ message: 'arquivo grande demais' });

      const result = await uploadItemPhoto(new File(['x'], 'a.png'));

      expect(result).toEqual({ publicUrl: null, error: { message: 'arquivo grande demais' } });
    });
  });
});

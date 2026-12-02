import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import { setPushFlag, updatePassword, updatePerfil, uploadAvatar } from '../features/perfil/api';

describe('api do perfil', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeSupabase.reset();
  });

  it('updatePerfil grava os campos só na linha de quem está logado', async () => {
    const fields = { name: 'Ana', avatar_url: '', joined_project_at: '2026-03-01' };

    expect(await updatePerfil('u1', fields)).toEqual({ error: null });

    const call = fakeSupabase.callsTo('users', 'update')[0];
    expect(call.payload).toEqual(fields);
    expect(call.filters).toEqual([['eq', 'id', 'u1']]);
  });

  it('updatePerfil devolve o erro do banco', async () => {
    fakeSupabase.setTable('users', { error: { message: 'sem permissão' } });

    expect(await updatePerfil('u1', { name: 'Ana', avatar_url: '' })).toEqual({
      error: { message: 'sem permissão' },
    });
  });

  it('setPushFlag liga e desliga notif_push', async () => {
    await setPushFlag('u1', true);
    await setPushFlag('u1', false);

    const updates = fakeSupabase.callsTo('users', 'update');
    expect(updates.map(call => call.payload)).toEqual([
      { notif_push: true },
      { notif_push: false },
    ]);
    expect(updates[0].filters).toContainEqual(['eq', 'id', 'u1']);
  });

  it('updatePassword usa o auth do Supabase e devolve o erro dele', async () => {
    await updatePassword('segredo123');
    expect(fakeSupabase.client.auth.updateUser).toHaveBeenCalledWith({ password: 'segredo123' });

    vi.mocked(fakeSupabase.client.auth.updateUser).mockResolvedValueOnce({
      error: { message: 'senha fraca' },
    });
    expect(await updatePassword('123')).toEqual({ error: { message: 'senha fraca' } });
  });

  describe('uploadAvatar', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-02T12:00:00Z'));
    });
    afterEach(() => vi.useRealTimers());

    it('envia para o bucket avatars com o id da pessoa no nome e devolve o endereço público', async () => {
      const file = new File(['x'], 'minha foto.jpeg', { type: 'image/jpeg' });

      const result = await uploadAvatar(file, 'u1');

      const path = `u1-${Date.now()}.jpeg`;
      expect(fakeSupabase.uploads).toEqual([
        { bucket: 'avatars', path, file, options: { upsert: true } },
      ]);
      expect(result).toEqual({ publicUrl: `https://arquivos.test/avatars/${path}`, error: null });
    });

    it('falha no envio: devolve o erro e nenhum endereço', async () => {
      fakeSupabase.failUploadsWith({ message: 'bucket cheio' });

      expect(await uploadAvatar(new File(['x'], 'a.png'), 'u1')).toEqual({
        publicUrl: null,
        error: { message: 'bucket cheio' },
      });
    });
  });
});

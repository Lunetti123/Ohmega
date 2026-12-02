import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client };
});

import { fakeSupabase } from './fakeSupabase';
import { sendPasswordReset, signInWithPassword, signUpWithPassword } from '../features/auth/api';

describe('api de login', () => {
  beforeEach(() => vi.clearAllMocks());

  it('signInWithPassword entra com e-mail e senha', async () => {
    await signInWithPassword('ana@ohmega.dev', 'segredo');

    expect(fakeSupabase.client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ana@ohmega.dev',
      password: 'segredo',
    });
  });

  it('signUpWithPassword leva o nome nos metadados do Auth', async () => {
    await signUpWithPassword('ana@ohmega.dev', 'segredo', 'Ana Souza');

    expect(fakeSupabase.client.auth.signUp).toHaveBeenCalledWith({
      email: 'ana@ohmega.dev',
      password: 'segredo',
      options: { data: { full_name: 'Ana Souza' } },
    });
  });

  it('sendPasswordReset pede o link de recuperação com o endereço de volta', async () => {
    await sendPasswordReset('ana@ohmega.dev', 'https://ohmega.vercel.app/profile?recovery=1');

    expect(fakeSupabase.client.auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@ohmega.dev', {
      redirectTo: 'https://ohmega.vercel.app/profile?recovery=1',
    });
  });

  it('uma falha de rede continua chegando como exceção (a tela trata)', async () => {
    vi.mocked(fakeSupabase.client.auth.signInWithPassword).mockRejectedValueOnce(
      new TypeError('Failed to fetch'),
    );

    await expect(signInWithPassword('ana@ohmega.dev', 'x')).rejects.toThrow('Failed to fetch');
  });
});

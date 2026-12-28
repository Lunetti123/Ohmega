import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => {
  const state = {
    configured: true,
    authCallback: null as ((event: string, session: unknown) => unknown) | null,
  };
  const unsubscribe = vi.fn();
  const onAuthStateChange = vi.fn((callback: (event: string, session: unknown) => unknown) => {
    state.authCallback = callback;
    return { data: { subscription: { unsubscribe } } };
  });
  const getSession = vi.fn();
  const signOut = vi.fn();
  const maybeSingleSelect = vi.fn();
  const maybeSingleUpsert = vi.fn();
  const updateEq = vi.fn();
  const update = vi.fn(() => ({ eq: updateEq }));
  const from = vi.fn(() => ({
    select: () => ({ eq: () => ({ maybeSingle: maybeSingleSelect }) }),
    upsert: () => ({ select: () => ({ maybeSingle: maybeSingleUpsert }) }),
    update,
  }));
  return {
    state,
    unsubscribe,
    onAuthStateChange,
    getSession,
    signOut,
    maybeSingleSelect,
    maybeSingleUpsert,
    updateEq,
    update,
    from,
  };
});

vi.mock('../lib/supabase', () => ({
  get isSupabaseConfigured() {
    return mocks.state.configured;
  },
  supabase: {
    auth: {
      onAuthStateChange: mocks.onAuthStateChange,
      getSession: mocks.getSession,
      signOut: mocks.signOut,
    },
    from: mocks.from,
  },
}));

import AuthProvider from '../features/auth/AuthProvider';
import { useAuth, useProfile } from '../features/auth/useAuth';
import { useProfileStore } from '../stores/useProfileStore';
import { setPublicEvaluationModeForTests } from '../lib/publicMode';

const SESSION = { user: { id: 'u-1', email: 'lucas@ohmega.dev' } };

function profileRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u-1',
    name: 'Lucas',
    email: 'lucas@ohmega.dev',
    role: 'member',
    avatar_url: null,
    joined_project_at: null,
    notif_push: false,
    notif_email: false,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function LocationDisplay() {
  const location = useLocation();
  return <p data-testid="location">{location.pathname + location.search}</p>;
}

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>{children}</AuthProvider>
      <LocationDisplay />
    </MemoryRouter>
  );
}

/** Dispara um evento do Supabase como o cliente faz. */
function emit(event: string, session: unknown = null) {
  act(() => {
    mocks.state.authCallback?.(event, session);
  });
}

/** Deixa os timers de 0 ms e as promessas pendentes rodarem. */
async function settle() {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 30));
  });
}

function renderAuth() {
  const statuses: string[] = [];
  const rendered = renderHook(
    () => {
      const auth = useAuth();
      statuses.push(auth.status);
      return auth;
    },
    { wrapper: Wrapper },
  );
  return { ...rendered, statuses };
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.state.configured = true;
    mocks.state.authCallback = null;
    mocks.getSession.mockReset();
    mocks.signOut.mockReset();
    mocks.maybeSingleSelect.mockReset();
    mocks.maybeSingleUpsert.mockReset();
    mocks.updateEq.mockReset();
    mocks.getSession.mockResolvedValue({ data: { session: SESSION }, error: null });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.maybeSingleSelect.mockResolvedValue({ data: profileRow(), error: null });
    mocks.updateEq.mockResolvedValue({ error: null });
    useProfileStore.getState().clearProfile();
  });

  it('começa em loading, sem perfil, e assina o Supabase uma única vez', () => {
    const { result } = renderAuth();

    expect(result.current.status).toBe('loading');
    expect(result.current.profile).toBeNull();
    expect(mocks.onAuthStateChange).toHaveBeenCalledTimes(1);
  });

  it('INITIAL_SESSION sem sessão: unauthenticated, sem consultar o banco', async () => {
    const { result } = renderAuth();

    emit('INITIAL_SESSION', null);

    expect(result.current.status).toBe('unauthenticated');
    expect(result.current.reason).toBeNull();
    await settle();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('INITIAL_SESSION com sessão: busca o perfil e fica authenticated', async () => {
    const { result } = renderAuth();

    emit('INITIAL_SESSION', SESSION);
    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.profile?.id).toBe('u-1');
    expect(result.current.profile?.role).toBe('member');
    expect(result.current.error).toBeNull();
  });

  it('erro de rede ao buscar o perfil: network_error, e refresh() tenta de novo', async () => {
    mocks.maybeSingleSelect.mockResolvedValueOnce({
      data: null,
      error: { message: 'TypeError: Failed to fetch' },
    });
    const { result } = renderAuth();

    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('network_error'));
    expect(result.current.error).toBe('TypeError: Failed to fetch');
    expect(result.current.profile).toBeNull();
    // A sessão fica guardada: tentar de novo não pode passar por logout.
    expect(mocks.signOut).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.status).toBe('authenticated');
    expect(result.current.profile?.id).toBe('u-1');
  });

  it('perfil ausente (e o upsert do cliente barrado): profile_missing', async () => {
    mocks.maybeSingleSelect.mockResolvedValue({ data: null, error: null });
    mocks.maybeSingleUpsert.mockResolvedValue({
      data: null,
      error: { message: 'new row violates row-level security policy' },
    });
    const { result } = renderAuth();

    emit('INITIAL_SESSION', SESSION);

    await waitFor(() => expect(result.current.status).toBe('profile_missing'));
    expect(result.current.profile).toBeNull();
  });

  it('perfil ausente, mas o upsert do cliente cria a linha: authenticated como public', async () => {
    mocks.maybeSingleSelect.mockResolvedValue({ data: null, error: null });
    mocks.maybeSingleUpsert.mockResolvedValue({
      data: profileRow({ role: 'public' }),
      error: null,
    });
    const { result } = renderAuth();

    emit('INITIAL_SESSION', SESSION);

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.profile?.role).toBe('public');
  });

  it('PASSWORD_RECOVERY leva para /profile?recovery=1 e resolve a sessão', async () => {
    const { result } = renderAuth();
    expect(screen.getByTestId('location')).toHaveTextContent('/');

    emit('PASSWORD_RECOVERY', SESSION);

    expect(screen.getByTestId('location')).toHaveTextContent('/profile?recovery=1');
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
  });

  it('SIGNED_OUT limpa o perfil; se havia alguém logado, o motivo é session_expired', async () => {
    const { result } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(useProfileStore.getState().profile?.id).toBe('u-1');

    emit('SIGNED_OUT', null);

    expect(result.current.status).toBe('unauthenticated');
    expect(result.current.reason).toBe('session_expired');
    expect(result.current.profile).toBeNull();
    expect(useProfileStore.getState().profile).toBeNull();
  });

  it('o callback do Supabase é síncrono e não chama o Supabase por dentro', async () => {
    const { result } = renderAuth();

    act(() => {
      const returned = mocks.state.authCallback?.('INITIAL_SESSION', SESSION);
      // Nada de async: o callback não devolve promessa e nada falou com o Supabase ainda.
      expect(returned).toBeUndefined();
      expect(mocks.getSession).not.toHaveBeenCalled();
      expect(mocks.from).not.toHaveBeenCalled();
    });

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(mocks.getSession).toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalledWith('users');
  });

  it('mantém uma só assinatura ao renderizar e navegar de novo, e cancela ao desmontar', () => {
    const { rerender, unmount } = renderAuth();

    rerender();
    rerender();

    expect(mocks.onAuthStateChange).toHaveBeenCalledTimes(1);
    expect(mocks.unsubscribe).not.toHaveBeenCalled();

    unmount();
    expect(mocks.unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('SIGNED_IN repetido do mesmo usuário (voltar para a aba) não recarrega o perfil', async () => {
    const { result, statuses } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(mocks.maybeSingleSelect).toHaveBeenCalledTimes(1);
    const renderedSoFar = statuses.length;

    emit('SIGNED_IN', SESSION);
    emit('TOKEN_REFRESHED', SESSION);
    await settle();

    expect(mocks.maybeSingleSelect).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('authenticated');
    expect(statuses.slice(renderedSoFar)).not.toContain('loading');
  });

  it('login depois de uma sessão vazia: SIGNED_IN já marca loading e resolve o perfil', async () => {
    const { result } = renderAuth();
    emit('INITIAL_SESSION', null);
    expect(result.current.status).toBe('unauthenticated');

    emit('SIGNED_IN', SESSION);
    // Marcado como loading na hora, para a rota protegida não mandar de volta ao login.
    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.status).toBe('authenticated'));
  });

  it('troca de usuário (SIGNED_IN de outra conta) volta a resolver o perfil', async () => {
    const { result } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));

    const other = { user: { id: 'u-2', email: 'outra@ohmega.dev' } };
    mocks.getSession.mockResolvedValue({ data: { session: other }, error: null });
    mocks.maybeSingleSelect.mockResolvedValue({
      data: profileRow({ id: 'u-2', email: 'outra@ohmega.dev', name: 'Outra' }),
      error: null,
    });

    emit('SIGNED_IN', other);
    expect(result.current.status).toBe('loading');

    await waitFor(() => expect(result.current.profile?.id).toBe('u-2'));
  });

  it('sincroniza o e-mail do login quando difere do perfil, sem bloquear o callback', async () => {
    mocks.maybeSingleSelect.mockResolvedValue({
      data: profileRow({ email: 'antigo@ohmega.dev' }),
      error: null,
    });
    const { result } = renderAuth();

    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));

    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ email: 'lucas@ohmega.dev' }));
    expect(mocks.updateEq).toHaveBeenCalledWith('id', 'u-1');
    // Só o e-mail é escrito: nada de cargo.
    expect(mocks.update).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.profile?.email).toBe('lucas@ohmega.dev'));
  });

  it('não escreve no banco quando o e-mail já é o mesmo', async () => {
    const { result } = renderAuth();

    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    await settle();

    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('USER_UPDATED com e-mail novo atualiza o e-mail do perfil', async () => {
    const { result } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(mocks.update).not.toHaveBeenCalled();

    emit('USER_UPDATED', { user: { id: 'u-1', email: 'novo@ohmega.dev' } });

    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ email: 'novo@ohmega.dev' }));
  });

  it('refresh({ silent: true }) revalida o perfil sem passar por loading', async () => {
    const { result, statuses } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    const renderedSoFar = statuses.length;

    mocks.maybeSingleSelect.mockResolvedValueOnce({
      data: profileRow({ role: 'admin' }),
      error: null,
    });
    let fresh: Awaited<ReturnType<typeof result.current.refresh>> = null;
    await act(async () => {
      fresh = await result.current.refresh({ silent: true });
    });

    expect(fresh).toMatchObject({ role: 'admin' });
    expect(result.current.profile?.role).toBe('admin');
    expect(statuses.slice(renderedSoFar)).not.toContain('loading');
  });

  it('revalidação silenciosa sem rede mantém o perfil que já estava na tela', async () => {
    const { result } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));

    mocks.maybeSingleSelect.mockResolvedValueOnce({
      data: null,
      error: { message: 'TypeError: Failed to fetch' },
    });
    let fresh: Awaited<ReturnType<typeof result.current.refresh>> = null;
    await act(async () => {
      fresh = await result.current.refresh({ silent: true });
    });

    expect(result.current.status).toBe('authenticated');
    expect(fresh).toMatchObject({ id: 'u-1' });
  });

  it('signOut() marca signed_out antes de sair e chama o Supabase', async () => {
    const { result } = renderAuth();
    emit('INITIAL_SESSION', SESSION);
    await waitFor(() => expect(result.current.status).toBe('authenticated'));

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.status).toBe('unauthenticated');
    expect(result.current.reason).toBe('signed_out');
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(useProfileStore.getState().profile).toBeNull();

    // O evento SIGNED_OUT que chega depois não troca o motivo por session_expired.
    emit('SIGNED_OUT', null);
    expect(result.current.reason).toBe('signed_out');
  });

  it('sem configuração do Supabase: unauthenticated com config_error e sem assinatura', () => {
    mocks.state.configured = false;

    const { result } = renderAuth();

    expect(result.current.status).toBe('unauthenticated');
    expect(result.current.reason).toBe('config_error');
    expect(mocks.onAuthStateChange).not.toHaveBeenCalled();
  });
});

describe('useAuth e useProfile', () => {
  beforeEach(() => {
    mocks.state.configured = true;
    useProfileStore.getState().clearProfile();
  });

  it('useAuth fora do AuthProvider avisa com uma mensagem clara', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/);
    spy.mockRestore();
  });

  it('useProfile sem perfil carregado avisa com uma mensagem clara', () => {
    setPublicEvaluationModeForTests(false);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => renderHook(() => useProfile(), { wrapper: Wrapper })).toThrow(/RequireAuth/);
    } finally {
      spy.mockRestore();
      setPublicEvaluationModeForTests(null);
    }
  });

  it('useProfile devolve o perfil quando há alguém logado', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: SESSION }, error: null });
    mocks.maybeSingleSelect.mockResolvedValue({ data: profileRow(), error: null });

    function Nome() {
      const { status } = useAuth();
      return status === 'authenticated' ? <NomeDoPerfil /> : <p>carregando</p>;
    }
    function NomeDoPerfil() {
      return <p>{useProfile().name}</p>;
    }

    render(
      <Wrapper>
        <Nome />
      </Wrapper>,
    );
    emit('INITIAL_SESSION', SESSION);

    expect(await screen.findByText('Lucas')).toBeInTheDocument();
  });
});

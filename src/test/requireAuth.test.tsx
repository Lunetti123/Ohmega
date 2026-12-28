import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useMemo, useState, type ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { auth: { signOut: mocks.signOut } },
}));

import RequireAuth from '../components/RequireAuth';
import { AuthContext, type AuthContextValue } from '../features/auth/authContext';
import { useProfile } from '../features/auth/useAuth';
import { STAFF_ROLES, type AccessOptions } from '../lib/permissions';
import {
  GUEST_EVALUATION_PROFILE,
  setPublicEvaluationModeForTests,
} from '../lib/publicMode';
import { useProfileStore } from '../stores/useProfileStore';
import type { Profile } from '../types';

function makeProfile(role: Profile['role']): Profile {
  return {
    id: 'u-1',
    name: 'Lucas',
    email: 'lucas@ohmega.dev',
    role,
    avatar_url: null,
    joined_project_at: null,
    notif_push: false,
    notif_email: false,
    created_at: '2026-01-01T00:00:00Z',
  };
}

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: 'authenticated',
    profile: makeProfile('member'),
    error: null,
    reason: null,
    refresh: vi.fn(async () => null),
    signOut: vi.fn(async () => {}),
    ...overrides,
  };
}

function LocationDisplay({ label }: { label: string }) {
  const location = useLocation();
  return (
    <p data-testid={label}>
      {location.pathname}
      {location.search}
    </p>
  );
}

function Routed({ options = {} }: { options?: AccessOptions }) {
  return (
    <MemoryRouter initialEntries={['/area']}>
      <Routes>
        <Route path="/" element={<LocationDisplay label="home" />} />
        <Route path="/login" element={<LocationDisplay label="login" />} />
        <Route path="/dashboard" element={<p>página do dashboard</p>} />
        <Route element={<RequireAuth {...options} />}>
          <Route path="/area" element={<p>conteúdo protegido</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function renderGuard(value: AuthContextValue, options: AccessOptions = {}) {
  return render(
    <AuthContext.Provider value={value}>
      <Routed options={options} />
    </AuthContext.Provider>,
  );
}

describe('RequireAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setPublicEvaluationModeForTests(false);
    mocks.signOut.mockReset();
    mocks.signOut.mockResolvedValue({ error: null });
    useProfileStore.getState().clearProfile();
  });

  afterEach(() => {
    setPublicEvaluationModeForTests(null);
  });

  describe('carregando e sem sessão', () => {
    it('mostra o PageLoader enquanto carrega, sem soltar a página', () => {
      renderGuard(authValue({ status: 'loading', profile: null }));

      expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument();
      expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
    });

    it('sem sessão manda para /login', () => {
      renderGuard(authValue({ status: 'unauthenticated', profile: null }));

      expect(screen.getByTestId('login')).toHaveTextContent('/login');
      expect(screen.getByTestId('login').textContent).toBe('/login');
    });

    it('sem sessão, com motivo, manda para /login?reason=', () => {
      renderGuard(
        authValue({ status: 'unauthenticated', profile: null, reason: 'session_expired' }),
      );

      expect(screen.getByTestId('login')).toHaveTextContent('/login?reason=session_expired');
    });

    it('config_error também vira /login?reason=config_error', () => {
      renderGuard(authValue({ status: 'unauthenticated', profile: null, reason: 'config_error' }));

      expect(screen.getByTestId('login')).toHaveTextContent('/login?reason=config_error');
    });

    it('depois do "Sair" do próprio usuário, vai para a Home e não para o login', () => {
      renderGuard(authValue({ status: 'unauthenticated', profile: null, reason: 'signed_out' }));

      expect(screen.getByTestId('home')).toHaveTextContent('/');
      expect(screen.queryByTestId('login')).not.toBeInTheDocument();
    });
  });

  describe('falha de rede', () => {
    it('mostra a tela de erro com a mensagem e os dois botões, sem sair da conta', () => {
      renderGuard(
        authValue({ status: 'network_error', profile: null, error: 'TypeError: Failed to fetch' }),
      );

      expect(screen.getByText('Falha ao conectar ao servidor')).toBeInTheDocument();
      expect(
        screen.getByText(/Não foi possível conectar ao servidor do Ohmega/),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Tentar novamente/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Voltar ao Login/i })).toBeInTheDocument();
      expect(mocks.signOut).not.toHaveBeenCalled();
    });

    it('"Tentar novamente" chama refresh() e continua na mesma rota', () => {
      const value = authValue({ status: 'network_error', profile: null, error: 'Failed to fetch' });
      renderGuard(value);

      fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));

      expect(value.refresh).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('login')).not.toBeInTheDocument();
    });

    it('"Voltar ao Login" abre o login com o motivo e encerra a sessão', async () => {
      renderGuard(authValue({ status: 'network_error', profile: null, error: 'Failed to fetch' }));

      fireEvent.click(screen.getByRole('button', { name: /Voltar ao Login/i }));

      expect(await screen.findByTestId('login')).toHaveTextContent('/login?reason=network_error');
      await waitFor(() => expect(mocks.signOut).toHaveBeenCalledTimes(1));
    });
  });

  describe('perfil ausente', () => {
    it('encerra a sessão e vai para /login?reason=profile_missing', async () => {
      renderGuard(authValue({ status: 'profile_missing', profile: null }));

      expect(await screen.findByTestId('login')).toHaveTextContent('/login?reason=profile_missing');
      await waitFor(() => expect(mocks.signOut).toHaveBeenCalled());
    });
  });

  describe('autenticado', () => {
    it('sem opções, deixa passar qualquer cargo, até a conta pendente', () => {
      renderGuard(authValue({ profile: makeProfile('public') }));

      expect(screen.getByText('conteúdo protegido')).toBeInTheDocument();
    });

    it('com blockPublic, deixa passar quem já foi aprovado', () => {
      renderGuard(authValue({ profile: makeProfile('member') }), { blockPublic: true });

      expect(screen.getByText('conteúdo protegido')).toBeInTheDocument();
    });

    it('com blockPublic, a conta pendente vai para /dashboard (depois de conferir o cargo)', async () => {
      const value = authValue({ profile: makeProfile('public') });
      value.refresh = vi.fn(async () => makeProfile('public'));
      renderGuard(value, { blockPublic: true });

      expect(await screen.findByText('página do dashboard')).toBeInTheDocument();
      expect(value.refresh).toHaveBeenCalledWith({ silent: true });
      expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
    });

    it('allowedRoles barra o cargo que não está na lista', async () => {
      const value = authValue({ profile: makeProfile('member') });
      value.refresh = vi.fn(async () => makeProfile('member'));
      renderGuard(value, { allowedRoles: STAFF_ROLES });

      expect(await screen.findByText('página do dashboard')).toBeInTheDocument();
      expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
    });

    it('allowedRoles deixa passar o cargo da lista', () => {
      renderGuard(authValue({ profile: makeProfile('secretario') }), {
        allowedRoles: STAFF_ROLES,
      });

      expect(screen.getByText('conteúdo protegido')).toBeInTheDocument();
    });

    it('as duas opções valem juntas', async () => {
      const value = authValue({ profile: makeProfile('public') });
      value.refresh = vi.fn(async () => makeProfile('public'));
      renderGuard(value, { blockPublic: true, allowedRoles: ['public', 'admin'] });

      expect(await screen.findByText('página do dashboard')).toBeInTheDocument();
    });

    it('mostra o carregando enquanto confere o cargo, sem soltar a página nem redirecionar antes', () => {
      const value = authValue({ profile: makeProfile('public') });
      value.refresh = vi.fn(() => new Promise<Profile | null>(() => {}));
      renderGuard(value, { blockPublic: true });

      expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument();
      expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
      expect(screen.queryByText('página do dashboard')).not.toBeInTheDocument();
    });

    it('conta aprovada depois do login: o perfil guardado estava velho e a rota abre', async () => {
      // A conta entrou como "public" e foi aprovada enquanto a aba estava aberta. A rota pede
      // blockPublic: o RequireAuth confere no servidor antes de mandar para o Dashboard.
      function Aprovada({ children }: { children: ReactNode }) {
        const [profile, setProfile] = useState<Profile>(makeProfile('public'));
        const value = useMemo(
          () =>
            authValue({
              profile,
              refresh: vi.fn(async () => {
                const approved = makeProfile('member');
                setProfile(approved);
                return approved;
              }),
            }),
          [profile],
        );
        return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
      }

      render(
        <Aprovada>
          <Routed options={{ blockPublic: true }} />
        </Aprovada>,
      );

      expect(await screen.findByText('conteúdo protegido')).toBeInTheDocument();
      expect(screen.queryByText('página do dashboard')).not.toBeInTheDocument();
    });
  });

  describe('modo público de avaliação', () => {
    beforeEach(() => {
      setPublicEvaluationModeForTests(true);
    });

    it('visitante sem sessão acessa rota protegida direto sem ir para /login', () => {
      renderGuard(authValue({ status: 'unauthenticated', profile: null }), { blockPublic: true });

      expect(screen.getByText('conteúdo protegido')).toBeInTheDocument();
      expect(screen.queryByTestId('login')).not.toBeInTheDocument();
    });

    it('visitante sem sessão com falha de rede ou perfil ausente ainda acessa rota pública do painel', () => {
      const view = renderGuard(
        authValue({ status: 'network_error', profile: null, error: 'Failed to fetch' }),
        { blockPublic: true },
      );
      expect(screen.getByText('conteúdo protegido')).toBeInTheDocument();
      view.unmount();

      renderGuard(authValue({ status: 'profile_missing', profile: null }), { blockPublic: true });
      expect(screen.getByText('conteúdo protegido')).toBeInTheDocument();
      expect(mocks.signOut).not.toHaveBeenCalled();
    });

    it('rotas restritas à gestão (STAFF_ROLES) redirecionam visitante público para /dashboard', () => {
      renderGuard(authValue({ status: 'unauthenticated', profile: null }), {
        allowedRoles: STAFF_ROLES,
      });

      expect(screen.getByText('página do dashboard')).toBeInTheDocument();
      expect(screen.queryByText('conteúdo protegido')).not.toBeInTheDocument();
    });

    it('useProfile retorna GUEST_EVALUATION_PROFILE em modo público sem sessão', () => {
      const value = authValue({ status: 'unauthenticated', profile: null });
      const { result } = renderHook(() => useProfile(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
        ),
      });

      expect(result.current).toEqual(GUEST_EVALUATION_PROFILE);
    });

    it('useProfile lança erro fora do modo público quando não há perfil', () => {
      setPublicEvaluationModeForTests(false);
      const value = authValue({ status: 'unauthenticated', profile: null });
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() =>
        renderHook(() => useProfile(), {
          wrapper: ({ children }: { children: ReactNode }) => (
            <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
          ),
        }),
      ).toThrow(/RequireAuth/);
      spy.mockRestore();
    });
  });
});

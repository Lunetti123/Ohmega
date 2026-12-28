import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

type Handler = () => void;

interface FakeChannel {
  on: (type: string, filter: unknown, callback: Handler) => FakeChannel;
  subscribe: () => FakeChannel;
}

interface FakeQuery {
  select: () => FakeQuery;
  gt: () => FakeQuery;
  then: (resolve: (value: { count: number }) => unknown) => unknown;
}

const mocks = vi.hoisted(() => {
  const state = { unread: 2, onInsert: null as Handler | null };

  const channelObject: FakeChannel = {
    on: vi.fn((_type: string, _filter: unknown, callback: Handler) => {
      state.onInsert = callback;
      return channelObject;
    }),
    subscribe: vi.fn(() => channelObject),
  };

  // A consulta de contagem é "esperada" com await, então basta ser um objeto com `then`.
  const query: FakeQuery = {
    select: vi.fn(() => query),
    gt: vi.fn(() => query),
    then: (resolve: (value: { count: number }) => unknown) => resolve({ count: state.unread }),
  };

  return {
    state,
    channelObject,
    channel: vi.fn(() => channelObject),
    removeChannel: vi.fn(),
    from: vi.fn(() => query),
  };
});

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    channel: mocks.channel,
    removeChannel: mocks.removeChannel,
    from: mocks.from,
    auth: { signOut: vi.fn() },
  },
}));

import Sidebar, { type ActivePage } from '../components/Sidebar';
import { AuthContext, type AuthContextValue } from '../features/auth/authContext';
import { LATEST_CHANGELOG_ID } from '../data/changelog';
import type { Role } from '../lib/permissions';
import {
  GUEST_EVALUATION_PROFILE,
  setPublicEvaluationModeForTests,
} from '../lib/publicMode';
import { useCommandPaletteStore } from '../stores/useCommandPaletteStore';
import { useNotificationStore } from '../stores/useNotificationStore';
import type { Profile } from '../types';

function makeAuth(role: Role, signOut: () => Promise<void>): AuthContextValue {
  const profile: Profile = {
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
  return {
    status: 'authenticated',
    profile,
    error: null,
    reason: null,
    refresh: vi.fn(async () => profile),
    signOut,
  };
}

function LocationDisplay() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

interface Options {
  role?: Role;
  isOpen?: boolean;
  onToggle?: () => void;
  signOut?: () => Promise<void>;
  auth?: AuthContextValue;
}

function tree(active: ActivePage | null, options: Options = {}) {
  const auth =
    options.auth ?? makeAuth(options.role ?? 'member', options.signOut ?? vi.fn(async () => {}));
  return (
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar
          isOpen={options.isOpen ?? true}
          onToggle={options.onToggle ?? vi.fn()}
          active={active}
        />
        <LocationDisplay />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

function setWindowWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true, writable: true });
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setPublicEvaluationModeForTests(false);
    mocks.state.unread = 2;
    mocks.state.onInsert = null;
    localStorage.clear();
    localStorage.setItem('atualizacoes_last_seen', String(LATEST_CHANGELOG_ID));
    useNotificationStore.setState({ unreadComunicados: 0, unseenUpdates: 0 });
    useCommandPaletteStore.setState({ isOpen: false });
    setWindowWidth(1024);
  });

  afterEach(() => {
    setPublicEvaluationModeForTests(null);
    setWindowWidth(1024);
  });

  describe('itens de gestão', () => {
    it.each(['secretario', 'professora', 'admin', 'developer'] as const)(
      '%s vê "Gestão de Horas" e "Gerir Equipe"',
      role => {
        render(tree('dashboard', { role }));

        expect(screen.getByText('Gestão de Horas')).toBeInTheDocument();
        expect(screen.getByText('Gerir Equipe')).toBeInTheDocument();
      },
    );

    it.each(['member', 'public'] as const)('%s não vê os itens de gestão', role => {
      render(tree('dashboard', { role }));

      expect(screen.queryByText('Gestão de Horas')).not.toBeInTheDocument();
      expect(screen.queryByText('Gerir Equipe')).not.toBeInTheDocument();
      expect(screen.getByText('Comunicados')).toBeInTheDocument();
    });
  });

  describe('badge de comunicados e realtime', () => {
    it('mostra a contagem de comunicados não lidos', async () => {
      render(tree('dashboard'));
      await flush();

      expect(screen.getByText('2')).toBeInTheDocument();
    });

    it('assina o canal de comunicados e atualiza o badge quando chega um novo', async () => {
      render(tree('dashboard'));
      await flush();
      expect(mocks.channel).toHaveBeenCalledWith('sidebar-comunicados');
      expect(mocks.channelObject.subscribe).toHaveBeenCalledTimes(1);

      mocks.state.unread = 5;
      await act(async () => {
        mocks.state.onInsert?.();
      });
      await flush();

      expect(screen.getByText('5')).toBeInTheDocument();
      expect(screen.queryByText('2')).not.toBeInTheDocument();
    });

    it('mantém a mesma assinatura ao trocar de página e cancela só ao sair', async () => {
      const view = render(tree('dashboard'));
      await flush();

      view.rerender(tree('agenda'));
      view.rerender(tree('pecas'));
      view.rerender(tree('comunicados'));
      view.rerender(tree('agenda'));
      await flush();

      expect(mocks.channel).toHaveBeenCalledTimes(1);
      expect(mocks.channelObject.subscribe).toHaveBeenCalledTimes(1);
      expect(mocks.removeChannel).not.toHaveBeenCalled();

      view.unmount();
      expect(mocks.removeChannel).toHaveBeenCalledTimes(1);
    });

    it('o comunicado novo só conta fora da tela de comunicados, mesmo depois de navegar', async () => {
      const view = render(tree('dashboard'));
      await flush();

      view.rerender(tree('comunicados'));
      await flush();
      expect(screen.queryByText('2')).not.toBeInTheDocument(); // na tela de comunicados o badge zera

      mocks.from.mockClear();
      await act(async () => {
        mocks.state.onInsert?.();
      });
      expect(mocks.from).not.toHaveBeenCalled();

      view.rerender(tree('agenda'));
      await flush();
      mocks.from.mockClear();
      await act(async () => {
        mocks.state.onInsert?.();
      });
      expect(mocks.from).toHaveBeenCalledWith('comunicados');
    });

    it('sem perfil carregado não assina o canal', async () => {
      const auth = {
        ...makeAuth(
          'member',
          vi.fn(async () => {}),
        ),
        status: 'loading' as const,
        profile: null,
      };
      render(tree('dashboard', { auth }));
      await flush();

      expect(mocks.channel).not.toHaveBeenCalled();
      expect(mocks.from).not.toHaveBeenCalled();
    });
  });

  describe('sair, paleta e navegação', () => {
    it('"Sair" usa o signOut do AuthProvider e vai para a Home', async () => {
      const signOut = vi.fn(async () => {});
      render(tree('dashboard', { signOut }));

      fireEvent.click(screen.getByText('Sair'));
      await flush();

      expect(signOut).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('location')).toHaveTextContent('/');
      expect(screen.getByTestId('location').textContent).toBe('/');
    });

    it('o botão "Paleta de comandos" abre a paleta pela store, sem evento de teclado', () => {
      const onKeyDown = vi.fn();
      window.addEventListener('keydown', onKeyDown);
      render(tree('dashboard'));

      fireEvent.click(screen.getByText('Paleta de comandos'));

      expect(useCommandPaletteStore.getState().isOpen).toBe(true);
      expect(onKeyDown).not.toHaveBeenCalled();
      window.removeEventListener('keydown', onKeyDown);
    });

    it('no desktop, ir para uma página não fecha a Sidebar', () => {
      const onToggle = vi.fn();
      render(tree('dashboard', { onToggle }));

      fireEvent.click(screen.getByText('Agenda Oficial'));

      expect(screen.getByTestId('location').textContent).toBe('/agenda');
      expect(onToggle).not.toHaveBeenCalled();
    });

    it('no celular, ir para uma página fecha a Sidebar', () => {
      setWindowWidth(500);
      const onToggle = vi.fn();
      render(tree('dashboard', { onToggle }));

      fireEvent.click(screen.getByText('Almoxarifado'));

      expect(screen.getByTestId('location').textContent).toBe('/almoxarifado');
      expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('recolhida, mostra só os ícones (sem os nomes)', () => {
      render(tree('dashboard', { isOpen: false, role: 'admin' }));

      expect(screen.queryByText('Agenda Oficial')).not.toBeInTheDocument();
      expect(screen.queryByText('Gerir Equipe')).not.toBeInTheDocument();
    });

    it('inclui os atalhos institucionais para Agendar Laboratório e Site e Regimento', () => {
      render(tree('dashboard', { role: 'member' }));

      fireEvent.click(screen.getByText('Agendar Laboratório'));
      expect(screen.getByTestId('location').textContent).toBe('/agendamento');

      fireEvent.click(screen.getByText('Site e Regimento'));
      expect(screen.getByTestId('location').textContent).toBe('/regras');
    });
  });

  describe('modo público de avaliação', () => {
    beforeEach(() => {
      setPublicEvaluationModeForTests(true);
    });

    it('não assina canal realtime nem consulta comunicados e exibe selo Acesso Público', async () => {
      const auth: AuthContextValue = {
        status: 'unauthenticated',
        profile: null,
        error: null,
        reason: null,
        refresh: vi.fn(async () => null),
        signOut: vi.fn(async () => {}),
      };
      render(tree('dashboard', { auth }));
      await flush();

      expect(mocks.channel).not.toHaveBeenCalled();
      expect(mocks.from).not.toHaveBeenCalled();
      expect(screen.getByText('Acesso Público')).toBeInTheDocument();
      expect(screen.queryByText('Sair')).not.toBeInTheDocument();
      expect(screen.queryByText('Gestão de Horas')).not.toBeInTheDocument();
      expect(screen.queryByText('Gerir Equipe')).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('Voltar ao Início'));
      expect(screen.getByTestId('location').textContent).toBe('/');
    });

    it('também evita consultas com perfil convidado explícito', async () => {
      const auth: AuthContextValue = {
        status: 'authenticated',
        profile: GUEST_EVALUATION_PROFILE,
        error: null,
        reason: null,
        refresh: vi.fn(async () => GUEST_EVALUATION_PROFILE),
        signOut: vi.fn(async () => {}),
      };
      render(tree('dashboard', { auth }));
      await flush();

      expect(mocks.channel).not.toHaveBeenCalled();
      expect(mocks.from).not.toHaveBeenCalled();
      expect(screen.getByText('Acesso Público')).toBeInTheDocument();
    });

    it('mantém o perfil real e botão Sair para membro autenticado durante o modo público', async () => {
      const signOut = vi.fn(async () => {});
      render(tree('dashboard', { role: 'admin', signOut }));
      await flush();

      expect(screen.getByText('Sair')).toBeInTheDocument();
      expect(screen.getByText('Gerir Equipe')).toBeInTheDocument();
      expect(screen.queryByText('Acesso Público')).not.toBeInTheDocument();
    });
  });
});

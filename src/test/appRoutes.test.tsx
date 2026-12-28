import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => {
  const state = {
    authCallback: null as ((event: string, session: unknown) => unknown) | null,
    sidebarMounts: 0,
    /** Toda rota que chegou a montar uma página, na ordem (para provar que não passou pelo login). */
    visited: [] as string[],
  };
  const unsubscribe = vi.fn();
  return {
    state,
    unsubscribe,
    onAuthStateChange: vi.fn((callback: (event: string, session: unknown) => unknown) => {
      state.authCallback = callback;
      return { data: { subscription: { unsubscribe } } };
    }),
    getSession: vi.fn(),
    signOut: vi.fn(),
    maybeSingleSelect: vi.fn(),
    maybeSingleUpsert: vi.fn(),
    update: vi.fn(),
  };
});

/** Página de mentira: só um texto, para saber qual rota abriu. `links` vira links de navegação. */
const pageStub = vi.hoisted(() => async (label: string, links: string[] = []) => {
  const { createElement, useEffect } = await import('react');
  const { Link, useLocation } = await import('react-router-dom');
  return {
    default: function PageStub() {
      const location = useLocation();
      useEffect(() => {
        mocks.state.visited.push(location.pathname + location.search);
      }, [location.pathname, location.search]);
      return createElement(
        'main',
        { 'data-testid': 'page' },
        createElement('p', null, label),
        createElement('p', { 'data-testid': 'where' }, location.pathname + location.search),
        ...links.map(to => createElement(Link, { key: to, to }, `ir para ${to}`)),
      );
    },
  };
});

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      onAuthStateChange: mocks.onAuthStateChange,
      getSession: mocks.getSession,
      signOut: mocks.signOut,
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mocks.maybeSingleSelect }) }),
      upsert: () => ({ select: () => ({ maybeSingle: mocks.maybeSingleUpsert }) }),
      update: () => ({ eq: mocks.update }),
    }),
  },
}));

vi.mock('../pages/Home', () => pageStub('página home'));
vi.mock('../pages/About', () => pageStub('página sobre'));
vi.mock('../pages/Infraestrutura', () => pageStub('página infraestrutura'));
vi.mock('../pages/Regras', () => pageStub('página regras'));
vi.mock('../pages/Agendamento', () => pageStub('página agendamento'));
vi.mock('../pages/Login', () => pageStub('página login'));
vi.mock('../pages/NotFound', () => pageStub('página 404'));
vi.mock('../pages/Dashboard', () => pageStub('página dashboard', ['/agenda', '/membros']));
vi.mock('../pages/Profile', () => pageStub('página perfil'));
vi.mock('../pages/Agenda', () => pageStub('página agenda', ['/dashboard']));
vi.mock('../pages/Auditoria', () => pageStub('página auditoria'));
vi.mock('../pages/Comunicados', () => pageStub('página comunicados'));
vi.mock('../pages/Membros', () => pageStub('página membros'));
vi.mock('../pages/Horas', () => pageStub('página horas'));
vi.mock('../pages/Almoxarifado', () => pageStub('página almoxarifado'));
vi.mock('../pages/Projetos', () => pageStub('página projetos'));
vi.mock('../pages/ProjetoDetalhe', () => pageStub('página projeto'));
vi.mock('../pages/Atualizacoes', () => pageStub('página atualizações'));

// A Sidebar de verdade fala com o Realtime e é testada à parte (sidebar.test.tsx).
vi.mock('../components/Sidebar', async () => {
  const React = await import('react');
  const { useNavigate } = await import('react-router-dom');
  const { useAuth } = await import('../features/auth/useAuth');
  return {
    default: function SidebarStub(props: { active: string | null }) {
      const { signOut } = useAuth();
      const navigate = useNavigate();
      React.useEffect(() => {
        mocks.state.sidebarMounts += 1;
      }, []);
      return React.createElement(
        'aside',
        { 'data-testid': 'sidebar', 'data-active': String(props.active) },
        React.createElement(
          'button',
          {
            onClick: async () => {
              await signOut();
              navigate('/');
            },
          },
          'Sair',
        ),
      );
    },
  };
});

import App from '../App';
import { useCommandPaletteStore } from '../stores/useCommandPaletteStore';
import { useProfileStore } from '../stores/useProfileStore';
import type { Role } from '../lib/permissions';
import { setPublicEvaluationModeForTests } from '../lib/publicMode';

const SESSION = { user: { id: 'u-1', email: 'lucas@ohmega.dev' } };

function profileRow(role: Role) {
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

/** Abre o app numa rota e simula o evento inicial do Supabase (com ou sem sessão). */
function openApp(path: string, role: Role | null) {
  const session = role ? SESSION : null;
  mocks.getSession.mockResolvedValue({ data: { session }, error: null });
  mocks.maybeSingleSelect.mockResolvedValue({
    data: role ? profileRow(role) : null,
    error: null,
  });

  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  act(() => {
    mocks.state.authCallback?.('INITIAL_SESSION', session);
  });
  return view;
}

const PROTECTED_ROUTES = [
  '/dashboard',
  '/profile',
  '/comunicados',
  '/agenda',
  '/almoxarifado',
  '/horas',
  '/projetos',
  '/projetos/9f2c',
  '/auditoria',
  '/membros',
  '/atualizacoes',
];

describe('rotas do App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setPublicEvaluationModeForTests(false);
    mocks.state.authCallback = null;
    mocks.state.sidebarMounts = 0;
    mocks.state.visited = [];
    mocks.getSession.mockReset();
    mocks.signOut.mockReset();
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.maybeSingleSelect.mockReset();
    mocks.maybeSingleUpsert.mockReset();
    mocks.update.mockReset();
    mocks.update.mockResolvedValue({ error: null });
    useProfileStore.getState().clearProfile();
    useCommandPaletteStore.setState({ isOpen: false });
  });

  describe('sem sessão', () => {
    it.each(PROTECTED_ROUTES)('%s manda para o login', async route => {
      openApp(route, null);

      expect(await screen.findByText('página login')).toBeInTheDocument();
      expect(screen.getByTestId('where').textContent).toBe('/login');
      expect(screen.queryByTestId('sidebar')).not.toBeInTheDocument();
    });

    it.each([
      ['/', 'página home'],
      ['/sobre', 'página sobre'],
      ['/infraestrutura', 'página infraestrutura'],
      ['/regras', 'página regras'],
      ['/agendamento', 'página agendamento'],
      ['/login', 'página login'],
    ])('%s continua abrindo', async (route, text) => {
      openApp(route, null);

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(screen.getByTestId('where').textContent).toBe(route);
    });

    it('rota que não existe abre a página 404', async () => {
      openApp('/nao-existe', null);

      expect(await screen.findByText('página 404')).toBeInTheDocument();
    });
  });

  describe('com sessão', () => {
    it('abre a página dentro do shell, com uma Sidebar só', async () => {
      openApp('/dashboard', 'member');

      expect(await screen.findByText('página dashboard')).toBeInTheDocument();
      expect(screen.getAllByTestId('sidebar')).toHaveLength(1);
      expect(screen.getByTestId('sidebar')).toHaveAttribute('data-active', 'dashboard');
    });

    it('a Sidebar continua montada ao navegar entre as páginas internas', async () => {
      openApp('/dashboard', 'secretario');
      await screen.findByText('página dashboard');

      fireEvent.click(screen.getByText('ir para /agenda'));
      expect(await screen.findByText('página agenda')).toBeInTheDocument();
      expect(screen.getByTestId('sidebar')).toHaveAttribute('data-active', 'agenda');

      fireEvent.click(screen.getByText('ir para /dashboard'));
      expect(await screen.findByText('página dashboard')).toBeInTheDocument();

      fireEvent.click(screen.getByText('ir para /membros'));
      expect(await screen.findByText('página membros')).toBeInTheDocument();
      expect(screen.getByTestId('sidebar')).toHaveAttribute('data-active', 'membros');

      expect(mocks.state.sidebarMounts).toBe(1);
    });

    it.each([
      ['/sobre', 'página sobre'],
      ['/infraestrutura', 'página infraestrutura'],
      ['/regras', 'página regras'],
    ])('%s continua abrindo para quem está logado, sem montar a Sidebar', async (route, text) => {
      openApp(route, 'member');

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(screen.queryByTestId('sidebar')).not.toBeInTheDocument();
    });

    it('integrante abre as rotas de conta aprovada', async () => {
      for (const route of ['/agenda', '/comunicados', '/projetos/9f2c', '/horas']) {
        const view = openApp(route, 'member');
        expect(await screen.findByTestId('where')).toHaveTextContent(route);
        view.unmount();
        vi.clearAllMocks();
        mocks.state.authCallback = null;
        useProfileStore.getState().clearProfile();
      }
    });

    it('integrante em /membros vai para o Dashboard', async () => {
      openApp('/membros', 'member');

      expect(await screen.findByText('página dashboard')).toBeInTheDocument();
      expect(screen.queryByText('página membros')).not.toBeInTheDocument();
    });

    it('conta pendente abre o Dashboard e o Perfil', async () => {
      const dashboard = openApp('/dashboard', 'public');
      expect(await screen.findByText('página dashboard')).toBeInTheDocument();
      dashboard.unmount();

      vi.clearAllMocks();
      mocks.state.authCallback = null;
      useProfileStore.getState().clearProfile();
      openApp('/profile', 'public');
      expect(await screen.findByText('página perfil')).toBeInTheDocument();
    });

    it.each(['/agenda', '/horas', '/projetos', '/membros', '/atualizacoes'])(
      'conta pendente em %s vai para o Dashboard',
      async route => {
        openApp(route, 'public');

        expect(await screen.findByText('página dashboard')).toBeInTheDocument();
        expect(screen.getByTestId('where').textContent).toBe('/dashboard');
      },
    );

    it('conta pendente aprovada depois do login entra sem recarregar a página', async () => {
      openApp('/dashboard', 'public');
      await screen.findByText('página dashboard');

      // Uma pessoa da gestão aprovou a conta enquanto a aba estava aberta.
      mocks.maybeSingleSelect.mockResolvedValue({ data: profileRow('member'), error: null });
      fireEvent.click(screen.getByText('ir para /agenda'));

      expect(await screen.findByText('página agenda')).toBeInTheDocument();
    });

    it.each(['secretario', 'professora', 'admin', 'developer'] as const)(
      '%s abre /membros',
      async role => {
        openApp('/membros', role);

        expect(await screen.findByText('página membros')).toBeInTheDocument();
      },
    );
  });

  describe('estados do guard', () => {
    it('falha de rede: tela de erro, sem sair da conta, e "Tentar novamente" abre a página', async () => {
      mocks.getSession.mockResolvedValue({ data: { session: SESSION }, error: null });
      mocks.maybeSingleSelect.mockResolvedValueOnce({
        data: null,
        error: { message: 'TypeError: Failed to fetch' },
      });
      mocks.maybeSingleSelect.mockResolvedValue({ data: profileRow('member'), error: null });
      render(
        <MemoryRouter initialEntries={['/agenda']}>
          <App />
        </MemoryRouter>,
      );
      act(() => {
        mocks.state.authCallback?.('INITIAL_SESSION', SESSION);
      });

      expect(await screen.findByText('Falha ao conectar ao servidor')).toBeInTheDocument();
      expect(mocks.signOut).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));

      expect(await screen.findByText('página agenda')).toBeInTheDocument();
    });

    it('"Voltar ao Login" na falha de rede abre o login com o motivo', async () => {
      mocks.getSession.mockResolvedValue({ data: { session: SESSION }, error: null });
      mocks.maybeSingleSelect.mockResolvedValue({
        data: null,
        error: { message: 'TypeError: Failed to fetch' },
      });
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <App />
        </MemoryRouter>,
      );
      act(() => {
        mocks.state.authCallback?.('INITIAL_SESSION', SESSION);
      });
      await screen.findByText('Falha ao conectar ao servidor');

      fireEvent.click(screen.getByRole('button', { name: /Voltar ao Login/i }));

      expect(await screen.findByText('página login')).toBeInTheDocument();
      expect(screen.getByTestId('where').textContent).toBe('/login?reason=network_error');
    });

    it('perfil ausente: encerra a sessão e abre o login com o motivo', async () => {
      mocks.getSession.mockResolvedValue({ data: { session: SESSION }, error: null });
      mocks.maybeSingleSelect.mockResolvedValue({ data: null, error: null });
      mocks.maybeSingleUpsert.mockResolvedValue({
        data: null,
        error: { message: 'new row violates row-level security policy' },
      });
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <App />
        </MemoryRouter>,
      );
      act(() => {
        mocks.state.authCallback?.('INITIAL_SESSION', SESSION);
      });

      expect(await screen.findByText('página login')).toBeInTheDocument();
      expect(screen.getByTestId('where').textContent).toBe('/login?reason=profile_missing');
      await waitFor(() => expect(mocks.signOut).toHaveBeenCalled());
    });

    it('"Sair" vai para a Home, sem passar pelo login', async () => {
      // O signOut de verdade vai ao servidor: o estado "sem sessão" aparece antes da resposta.
      mocks.signOut.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ error: null }), 60)),
      );
      openApp('/dashboard', 'member');
      await screen.findByText('página dashboard');

      fireEvent.click(screen.getByText('Sair'));

      expect(await screen.findByText('página home')).toBeInTheDocument();
      expect(screen.queryByText('página login')).not.toBeInTheDocument();
      // Nem por um instante: o login não pode ter chegado a montar no meio do caminho.
      expect(mocks.state.visited).toEqual(['/dashboard', '/']);
      expect(mocks.signOut).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('sidebar')).not.toBeInTheDocument();
    });

    it('sessão que acaba por fora (expirou ou saiu em outra aba) leva ao login com o motivo', async () => {
      openApp('/agenda', 'member');
      await screen.findByText('página agenda');

      act(() => {
        mocks.state.authCallback?.('SIGNED_OUT', null);
      });

      expect(await screen.findByText('página login')).toBeInTheDocument();
      expect(screen.getByTestId('where').textContent).toBe('/login?reason=session_expired');
    });

    it('PASSWORD_RECOVERY leva ao Perfil com ?recovery=1', async () => {
      openApp('/', null);
      await screen.findByText('página home');

      mocks.getSession.mockResolvedValue({ data: { session: SESSION }, error: null });
      mocks.maybeSingleSelect.mockResolvedValue({ data: profileRow('public'), error: null });
      act(() => {
        mocks.state.authCallback?.('PASSWORD_RECOVERY', SESSION);
      });

      expect(await screen.findByText('página perfil')).toBeInTheDocument();
      expect(screen.getByTestId('where').textContent).toBe('/profile?recovery=1');
    });
  });

  describe('atalho Ctrl+K', () => {
    // O cmdk (a paleta) usa ResizeObserver e scrollIntoView, que o jsdom não tem.
    beforeAll(() => {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      );
      Element.prototype.scrollIntoView = vi.fn();
    });

    afterAll(() => {
      vi.unstubAllGlobals();
    });

    it('abre e fecha a paleta de comandos pela store, em qualquer rota', async () => {
      openApp('/', null);
      await screen.findByText('página home');
      expect(screen.queryByRole('dialog', { name: 'Paleta de comandos' })).not.toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      expect(await screen.findByRole('dialog', { name: 'Paleta de comandos' })).toBeInTheDocument();
      expect(useCommandPaletteStore.getState().isOpen).toBe(true);

      fireEvent.keyDown(window, { key: 'k', metaKey: true });
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Paleta de comandos' }),
        ).not.toBeInTheDocument(),
      );
      expect(useCommandPaletteStore.getState().isOpen).toBe(false);
    });
  });
});

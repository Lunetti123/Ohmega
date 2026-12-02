import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ sidebarMounts: 0 }));

// A Sidebar de verdade fala com o Supabase e com o Realtime. Aqui só interessa o que o shell passa.
vi.mock('../components/Sidebar', async () => {
  const React = await import('react');
  return {
    default: function SidebarStub(props: {
      isOpen: boolean;
      onToggle: () => void;
      active: string | null;
      profile: { name: string };
    }) {
      React.useEffect(() => {
        mocks.sidebarMounts += 1;
      }, []);
      return React.createElement(
        'aside',
        {
          'data-testid': 'sidebar',
          'data-active': String(props.active),
          'data-open': String(props.isOpen),
          'data-user': props.profile?.name,
        },
        React.createElement('button', { onClick: props.onToggle }, 'alternar pela sidebar'),
      );
    },
  };
});

import AppShell from '../components/AppShell';
import { getActivePage, useShell } from '../components/shellState';
import { AuthContext, type AuthContextValue } from '../features/auth/authContext';
import type { Profile } from '../types';

const profile: Profile = {
  id: 'u-1',
  name: 'Lucas',
  email: 'lucas@ohmega.dev',
  role: 'member',
  avatar_url: null,
  joined_project_at: null,
  notif_push: false,
  notif_email: false,
  created_at: '2026-01-01T00:00:00Z',
};

const auth: AuthContextValue = {
  status: 'authenticated',
  profile,
  error: null,
  reason: null,
  refresh: vi.fn(async () => profile),
  signOut: vi.fn(async () => {}),
};

function Page({ name }: { name: string }) {
  const { sidebarOpen, toggleSidebar } = useShell();
  return (
    <main>
      <p>{`página ${name}`}</p>
      <p data-testid="shell-open">{String(sidebarOpen)}</p>
      <button onClick={toggleSidebar}>menu da página</button>
    </main>
  );
}

function GoTo({ to }: { to: string }) {
  const navigate = useNavigate();
  return <button onClick={() => navigate(to)}>{`ir para ${to}`}</button>;
}

function renderShell(initialPath = '/dashboard') {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[initialPath]}>
        <GoTo to="/agenda" />
        <GoTo to="/projetos/abc" />
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<Page name="dashboard" />} />
            <Route path="/agenda" element={<Page name="agenda" />} />
            <Route path="/projetos/:id" element={<Page name="projeto" />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

function setWindowWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true, writable: true });
}

describe('getActivePage', () => {
  it.each([
    ['/dashboard', 'dashboard'],
    ['/comunicados', 'comunicados'],
    ['/agenda', 'agenda'],
    ['/almoxarifado', 'almoxarifado'],
    ['/horas', 'horas'],
    ['/projetos', 'pecas'],
    ['/projetos/9f2c', 'pecas'],
    ['/auditoria', 'auditoria'],
    ['/membros', 'membros'],
    ['/profile', 'profile'],
    ['/atualizacoes', 'atualizacoes'],
    ['/dashboard/', 'dashboard'],
    ['/Agenda', 'agenda'],
  ])('%s marca o item %s', (pathname, expected) => {
    expect(getActivePage(pathname)).toBe(expected);
  });

  it.each(['/', '/login', '/sobre', '/nada', '/constructor', ''])(
    '%j não marca item nenhum',
    pathname => {
      expect(getActivePage(pathname)).toBeNull();
    },
  );
});

describe('AppShell', () => {
  beforeEach(() => {
    mocks.sidebarMounts = 0;
    setWindowWidth(1024);
  });

  afterEach(() => {
    setWindowWidth(1024);
  });

  it('mostra uma Sidebar só, com o perfil de quem está logado e a página da rota marcada', () => {
    renderShell('/dashboard');

    expect(screen.getAllByTestId('sidebar')).toHaveLength(1);
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-user', 'Lucas');
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-active', 'dashboard');
    expect(screen.getByText('página dashboard')).toBeInTheDocument();
  });

  it('a Sidebar continua montada quando a rota muda e o item ativo acompanha a rota', () => {
    renderShell('/dashboard');

    fireEvent.click(screen.getByText('ir para /agenda'));
    expect(screen.getByText('página agenda')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-active', 'agenda');

    fireEvent.click(screen.getByText('ir para /projetos/abc'));
    expect(screen.getByText('página projeto')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-active', 'pecas');

    expect(screen.getAllByTestId('sidebar')).toHaveLength(1);
    expect(mocks.sidebarMounts).toBe(1);
  });

  it('abre a Sidebar no desktop e o botão de menu da página a recolhe', () => {
    renderShell();

    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('shell-open')).toHaveTextContent('true');

    fireEvent.click(screen.getByText('menu da página'));

    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-open', 'false');
    expect(screen.getByTestId('shell-open')).toHaveTextContent('false');
  });

  it('o botão da própria Sidebar e o da página mexem no mesmo estado', () => {
    renderShell();

    fireEvent.click(screen.getByText('alternar pela sidebar'));
    expect(screen.getByTestId('shell-open')).toHaveTextContent('false');

    fireEvent.click(screen.getByText('menu da página'));
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-open', 'true');
  });

  it('o estado da Sidebar sobrevive à troca de página', () => {
    renderShell('/dashboard');
    fireEvent.click(screen.getByText('menu da página'));
    expect(screen.getByTestId('shell-open')).toHaveTextContent('false');

    fireEvent.click(screen.getByText('ir para /agenda'));

    expect(screen.getByText('página agenda')).toBeInTheDocument();
    expect(screen.getByTestId('shell-open')).toHaveTextContent('false');
    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-open', 'false');
  });

  it('no celular (menos de 768 px) a Sidebar começa fechada', () => {
    setWindowWidth(500);

    renderShell();

    expect(screen.getByTestId('sidebar')).toHaveAttribute('data-open', 'false');
  });
});

describe('useShell', () => {
  it('avisa quando é usado fora do AppShell', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useShell())).toThrow(/AppShell/);
    spy.mockRestore();
  });
});

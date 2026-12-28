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
        },
        React.createElement('button', { onClick: props.onToggle }, 'alternar pela sidebar'),
      );
    },
  };
});

import AppShell from '../components/AppShell';
import { getActivePage, isFixedHeightPage, useShell } from '../components/shellState';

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
    <MemoryRouter initialEntries={[initialPath]}>
      <GoTo to="/agenda" />
      <GoTo to="/projetos/abc" />
      <GoTo to="/atualizacoes" />
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<Page name="dashboard" />} />
          <Route path="/agenda" element={<Page name="agenda" />} />
          <Route path="/projetos/:id" element={<Page name="projeto" />} />
          <Route path="/atualizacoes" element={<Page name="atualizações" />} />
        </Route>
      </Routes>
    </MemoryRouter>,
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
    ['/agendamento', 'agendamento'],
    ['/regras', 'regras'],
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

describe('isFixedHeightPage', () => {
  it('só as Atualizações rolam por dentro, com a moldura na altura da janela', () => {
    expect(isFixedHeightPage('/atualizacoes')).toBe(true);
    for (const pathname of [
      '/dashboard',
      '/agenda',
      '/projetos/9f2c',
      '/membros',
      '/profile',
      '/',
    ]) {
      expect(isFixedHeightPage(pathname)).toBe(false);
    }
  });
});

describe('AppShell', () => {
  beforeEach(() => {
    mocks.sidebarMounts = 0;
    setWindowWidth(1024);
  });

  it('a moldura cresce com o conteúdo, menos nas Atualizações (altura da janela)', () => {
    renderShell('/dashboard');
    const frame = screen.getByTestId('sidebar').parentElement as HTMLElement;
    expect(frame).toHaveClass('min-h-screen');
    expect(frame).not.toHaveClass('h-screen');

    fireEvent.click(screen.getByText('ir para /atualizacoes'));
    expect(screen.getByText('página atualizações')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar').parentElement).toBe(frame); // o mesmo elemento, só muda a classe
    expect(frame).toHaveClass('h-screen');
    expect(frame).not.toHaveClass('min-h-screen');

    fireEvent.click(screen.getByText('ir para /agenda'));
    expect(frame).toHaveClass('min-h-screen');
    expect(frame).not.toHaveClass('h-screen');
  });

  afterEach(() => {
    setWindowWidth(1024);
  });

  it('mostra uma Sidebar só, com a página da rota marcada', () => {
    renderShell('/dashboard');

    expect(screen.getAllByTestId('sidebar')).toHaveLength(1);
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

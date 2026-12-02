import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ShellContext } from '../components/shellState';
import type { Profile } from '../types';

/** Perfil que `useProfile()` devolve nos testes de página (o teste troca `testAuth.profile`). */
export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'u-me',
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

export const testAuth: { profile: Profile } = { profile: makeProfile() };

/** O que o `vi.mock('../features/auth/useAuth')` devolve: o perfil de `testAuth`. */
export function fakeAuthModule() {
  return {
    useProfile: () => testAuth.profile,
    useAuth: () => ({
      status: 'authenticated' as const,
      profile: testAuth.profile,
      error: null,
      reason: null,
      refresh: async () => testAuth.profile,
      signOut: async () => {},
    }),
  };
}

/** Renderiza uma página interna como o AppShell faz: dentro do roteador e do contexto do shell. */
export function renderPage(ui: ReactElement, route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ShellContext.Provider value={{ sidebarOpen: true, toggleSidebar: () => {} }}>
        {ui}
      </ShellContext.Provider>
    </MemoryRouter>,
  );
}

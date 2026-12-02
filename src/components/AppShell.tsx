import { Suspense, useCallback, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useProfile } from '../features/auth/useAuth';
import PageLoader from './PageLoader';
import Sidebar from './Sidebar';
import { ShellContext, getActivePage } from './shellState';

/**
 * Moldura das telas internas: uma Sidebar só, que continua montada quando a rota muda, e o
 * conteúdo da página (`<Outlet />`) ao lado. O estado aberto/fechado da Sidebar mora aqui e as
 * páginas o acionam por useShell().
 */
export default function AppShell() {
  const profile = useProfile();
  const { pathname } = useLocation();
  // Aberta no desktop e fechada no celular, como cada página já fazia.
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const toggleSidebar = useCallback(() => setSidebarOpen(open => !open), []);
  const shell = useMemo(() => ({ sidebarOpen, toggleSidebar }), [sidebarOpen, toggleSidebar]);

  return (
    <ShellContext.Provider value={shell}>
      <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
        <Sidebar
          isOpen={sidebarOpen}
          onToggle={toggleSidebar}
          active={getActivePage(pathname)}
          profile={profile}
        />
        <Suspense
          fallback={
            <div className="flex-1">
              <PageLoader />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </div>
    </ShellContext.Provider>
  );
}

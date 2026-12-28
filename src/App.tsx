import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import AuthProvider from './features/auth/AuthProvider';
import { STAFF_ROLES } from './lib/permissions';
import { useCommandPaletteStore } from './stores/useCommandPaletteStore';
import ErrorBoundary from './components/ErrorBoundary';
import CommandPalette from './components/CommandPalette';
import PageLoader from './components/PageLoader';
import RequireAuth from './components/RequireAuth';

// Páginas carregadas apenas quando acessadas (lazy loading)
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Infraestrutura = lazy(() => import('./pages/Infraestrutura'));
const Regras = lazy(() => import('./pages/Regras'));
const Agendamento = lazy(() => import('./pages/Agendamento'));
const Login = lazy(() => import('./pages/Login'));
const AppShell = lazy(() => import('./components/AppShell'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const Agenda = lazy(() => import('./pages/Agenda'));
const Auditoria = lazy(() => import('./pages/Auditoria'));
const Comunicados = lazy(() => import('./pages/Comunicados'));
const Membros = lazy(() => import('./pages/Membros'));
const Horas = lazy(() => import('./pages/Horas'));
const Almoxarifado = lazy(() => import('./pages/Almoxarifado'));
const Projetos = lazy(() => import('./pages/Projetos'));
const ProjetoDetalhe = lazy(() => import('./pages/ProjetoDetalhe'));
const Atualizacoes = lazy(() => import('./pages/Atualizacoes'));
const NotFound = lazy(() => import('./pages/NotFound'));

function App() {
  // Ctrl+K / Cmd+K para abrir a paleta de comandos
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        useCommandPaletteStore.getState().toggle();
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <CommandPalette />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Públicas: fora do guard */}
            <Route path="/" element={<Home />} />
            <Route path="/sobre" element={<About />} />
            <Route path="/infraestrutura" element={<Infraestrutura />} />
            <Route path="/regras" element={<Regras />} />
            <Route path="/agendamento" element={<Agendamento />} />
            <Route path="/login" element={<Login />} />

            {/* Internas: só com sessão. O AppShell tem a Sidebar única e fica montado entre rotas. */}
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                {/* Aceitam a conta pendente (o Dashboard avisa que ela está em análise) */}
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />

                {/* Só contas já aprovadas */}
                <Route element={<RequireAuth blockPublic />}>
                  <Route path="/comunicados" element={<Comunicados />} />
                  <Route path="/agenda" element={<Agenda />} />
                  <Route path="/almoxarifado" element={<Almoxarifado />} />
                  <Route path="/horas" element={<Horas />} />
                  <Route path="/projetos" element={<Projetos />} />
                  <Route path="/projetos/:id" element={<ProjetoDetalhe />} />
                  <Route path="/auditoria" element={<Auditoria />} />
                  <Route path="/atualizacoes" element={<Atualizacoes />} />
                </Route>

                {/* Só a equipe de gestão */}
                <Route element={<RequireAuth allowedRoles={STAFF_ROLES} />}>
                  <Route path="/membros" element={<Membros />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;

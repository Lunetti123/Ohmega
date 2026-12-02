import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { useProfileStore } from './stores/useProfileStore';
import { useCommandPaletteStore } from './stores/useCommandPaletteStore';
import ErrorBoundary from './components/ErrorBoundary';
import CommandPalette from './components/CommandPalette';
import PageLoader from './components/PageLoader';

// Páginas carregadas apenas quando acessadas (lazy loading)
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Login = lazy(() => import('./pages/Login'));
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
  const navigate = useNavigate();

  // Sincroniza o email do auth com a tabela users e trata eventos de recuperação/logout
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        useProfileStore.getState().clearProfile();
        return;
      }

      if (event === 'PASSWORD_RECOVERY') {
        navigate('/profile?recovery=1');
      }

      if (
        session?.user?.email &&
        (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'INITIAL_SESSION')
      ) {
        try {
          await supabase
            .from('users')
            .update({ email: session.user.email })
            .eq('id', session.user.id);
        } catch {
          // Falha não-crítica de sincronização em segundo plano
        }
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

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
        <CommandPalette />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sobre" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/auditoria" element={<Auditoria />} />
            <Route path="/comunicados" element={<Comunicados />} />
            <Route path="/membros" element={<Membros />} />
            <Route path="/almoxarifado" element={<Almoxarifado />} />
            <Route path="/horas" element={<Horas />} />
            <Route path="/projetos" element={<Projetos />} />
            <Route path="/projetos/:id" element={<ProjetoDetalhe />} />
            <Route path="/atualizacoes" element={<Atualizacoes />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
    </ErrorBoundary>
  );
}

export default App;

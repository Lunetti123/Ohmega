import { useEffect, useState, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { AIProvider } from './lib/AIContext';
import { supabase } from './lib/supabase';
import { useProfileStore } from './stores/useProfileStore';
import ErrorBoundary from './components/ErrorBoundary';
import AIAssistantPanel from './components/AIAssistantPanel';
import AIFloatingButton from './components/AIFloatingButton';
import CommandPalette from './components/CommandPalette';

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
const Stats = lazy(() => import('./pages/Stats'));
const Atualizacoes = lazy(() => import('./pages/Atualizacoes'));
const NotFound = lazy(() => import('./pages/NotFound'));

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#121212] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-ohmega-green border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function App() {
  const [cmdOpen, setCmdOpen] = useState(false);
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
        setCmdOpen(p => !p);
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <ErrorBoundary>
      <AIProvider>
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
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
            <Route path="/stats" element={<Stats />} />
            <Route path="/atualizacoes" element={<Atualizacoes />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <AIAssistantPanel />
        <AIFloatingButton />
      </AIProvider>
    </ErrorBoundary>
  );
}

export default App;

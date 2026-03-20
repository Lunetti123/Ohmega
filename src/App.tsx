import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { AIProvider } from './lib/AIContext';
import { supabase } from './lib/supabase';
import AIAssistantPanel from './components/AIAssistantPanel';
import AIFloatingButton from './components/AIFloatingButton';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Agenda from './pages/Agenda';
import Auditoria from './pages/Auditoria';
import Comunicados from './pages/Comunicados';
import Membros from './pages/Membros';
import Almoxarifado from './pages/Almoxarifado';
import Projetos from './pages/Projetos';
import ProjetoDetalhe from './pages/ProjetoDetalhe';
import Stats from './pages/Stats';

function App() {
  // Sincroniza o email do auth com a tabela users (necessário para notificações por email)
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        supabase.from('users').update({ email: session.user.email }).eq('id', session.user.id);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <AIProvider>
      <Routes>
        <Route path="/"                    element={<Home />} />
        <Route path="/login"               element={<Login />} />
        <Route path="/dashboard"           element={<Dashboard />} />
        <Route path="/profile"             element={<Profile />} />
        <Route path="/agenda"              element={<Agenda />} />
        <Route path="/auditoria"           element={<Auditoria />} />
        <Route path="/comunicados"         element={<Comunicados />} />
        <Route path="/membros"             element={<Membros />} />
        <Route path="/almoxarifado"        element={<Almoxarifado />} />
        <Route path="/projetos"            element={<Projetos />} />
        <Route path="/projetos/:id"        element={<ProjetoDetalhe />} />
        <Route path="/stats"               element={<Stats />} />
      </Routes>
      <AIAssistantPanel />
      <AIFloatingButton />
    </AIProvider>
  );
}

export default App;

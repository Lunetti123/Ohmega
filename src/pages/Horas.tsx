import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import ToastContainer, { useToast } from '../components/Toast';
import {
  Clock, BarChart3, Users, Download,
  Loader2, Menu, FolderOpen, AlertTriangle
} from 'lucide-react';
import { exportToCSV } from '../lib/csv';

interface Profile {
  id: string;
  name: string;
  role: string;
  avatar_url: string | null;
}

export default function Horas() {
  const nav = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [sidebar, setSidebar] = useState(() => window.innerWidth >= 768);
  const { toasts, addToast, removeToast } = useToast();

  const [hourLogs, setHourLogs] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [filterProject, setFilterProject] = useState<string>('todos');
  const [filterUser, setFilterUser] = useState<string>('todos');
  const [allUsers, setAllUsers] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    authenticateSession({ blockPublic: true }).then(async (authResult) => {
      if (!active) return;
      if (authResult.status !== 'ok') {
        const errMsg = await handleFailedAuthSession(authResult, nav);
        if (active && errMsg) setAuthError(errMsg);
        if (active) setLoading(false);
        return;
      }
      setAuthError(null);
      setProfile(authResult.profile as Profile);

      // Load projects for filter
      const { data: pData } = await supabase.from('projects').select('id, title').order('title');
      if (active) setProjects(pData ?? []);

      // Load users
      const { data: uData } = await supabase.from('users').select('id, name, avatar_url').order('name');
      if (active) setAllUsers(uData ?? []);

      // Load logs
      const { data } = await supabase
        .from('hour_logs')
        .select('*, projects(title)')
        .order('log_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (active) {
        setHourLogs(data ?? []);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [nav, retryTick]);

  const exportCSV = () => {
    if (hourLogs.length === 0) return;
    const headers = ['Data', 'Membro', 'Projeto', 'Horas', 'Descrição', 'Tipo'];
    const rows = filteredLogs.map(l => [
      new Date(l.log_date + 'T12:00:00').toLocaleDateString('pt-BR'),
      l.user_name ?? '',
      l.projects?.title || 'Geral',
      l.hours.toString(),
      l.description || '',
      l.auto_estimated ? 'Estimativa Automática' : 'Manual',
    ]);
    exportToCSV(`relatorio_horas_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    addToast('Relatório CSV exportado!', 'success');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-ohmega-dark flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-ohmega-green mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white tracking-widest">CARREGANDO DADOS...</h2>
        </div>
      </div>
    );
  }

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setLoading(true);
        setAuthError(null);
        setRetryTick((t) => t + 1);
      }}
      onBackToLogin={async () => {
        await signOutClean();
        nav('/login?reason=network_error');
      }}
    />
  );

  const canManage = ['admin', 'developer', 'secretario', 'professora'].includes(profile?.role || '');

  if (!canManage) {
    return (
      <div className="min-h-screen bg-ohmega-dark text-white flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-sm">
          <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto" />
          <h1 className="text-2xl font-bold">Acesso Restrito</h1>
          <p className="text-gray-400">Apenas administradores e secretariado podem acessar a gestão de horas geral.</p>
          <button onClick={() => nav('/dashboard')} className="px-6 py-2 bg-gray-800 rounded-xl hover:bg-gray-700 transition">Voltar ao Dashboard</button>
        </div>
      </div>
    );
  }

  const filteredLogs = hourLogs.filter(l => {
    if (filterProject !== 'todos' && l.project_id !== filterProject) return false;
    if (filterUser !== 'todos' && l.user_id !== filterUser) return false;
    return true;
  });

  const totalHours = filteredLogs.reduce((acc, l) => acc + (l.hours || 0), 0);

  // Agrupamento por usuário para o card de resumo
  const userStats = allUsers.map(u => {
    const hours = filteredLogs.filter(l => l.user_id === u.id).reduce((acc, l) => acc + (l.hours || 0), 0);
    return { ...u, hours };
  }).filter(u => u.hours > 0).sort((a, b) => b.hours - a.hours);

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="horas" profile={profile} />

      <main className="flex-1 overflow-y-auto bg-[#121212]">
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-fade-in-up">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-black italic tracking-widest text-ohmega-green mix-blend-lighten uppercase drop-shadow-[0_0_15px_rgba(0,255,163,0.3)]">
                  GESTÃO DE HORAS
                </h1>
                <p className="text-gray-400 text-sm mt-1">Acompanhamento de carga horária da equipe</p>
              </div>
            </div>
            <button onClick={exportCSV} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-xl transition font-bold active:scale-95 text-sm w-full md:w-auto justify-center">
              <Download className="w-4 h-4" /> Exportar CSV
            </button>
          </div>

          {/* Resumo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in-up" style={{ animationDelay: '50ms' }}>
            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-ohmega-green/10 flex items-center justify-center border border-ohmega-green/20">
                <Clock className="w-6 h-6 text-ohmega-green" />
              </div>
              <div>
                <p className="text-gray-400 text-sm font-bold">Total Horas (Filtro)</p>
                <p className="text-2xl font-black text-white">{totalHours.toFixed(1)}h</p>
              </div>
            </div>
            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                <FolderOpen className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <p className="text-gray-400 text-sm font-bold">Projetos Ativos</p>
                <p className="text-2xl font-black text-white">{projects.length}</p>
              </div>
            </div>
            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                <Users className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <p className="text-gray-400 text-sm font-bold">Membros Atuantes</p>
                <p className="text-2xl font-black text-white">{userStats.length}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            
            {/* Lista Principal (2/3) */}
            <div className="lg:col-span-2 space-y-4">
              
              {/* Filtros */}
              <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-500 mb-1 block uppercase tracking-wider">Filtrar por Projeto</label>
                  <select
                    value={filterProject} onChange={e => setFilterProject(e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 rounded-xl px-3 py-2 text-sm focus:border-ohmega-green outline-none text-white h-[42px]"
                  >
                    <option value="todos">Todos os projetos</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-gray-500 mb-1 block uppercase tracking-wider">Filtrar por Membro</label>
                  <select
                    value={filterUser} onChange={e => setFilterUser(e.target.value)}
                    className="w-full bg-[#121212] border border-gray-800 rounded-xl px-3 py-2 text-sm focus:border-ohmega-green outline-none text-white h-[42px]"
                  >
                    <option value="todos">Todos os membros</option>
                    {allUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>

              {/* Tabela de Logs */}
              <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-[#1a1a1a] text-gray-400 uppercase text-[10px] tracking-wider border-b border-gray-800">
                      <tr>
                        <th className="px-4 py-3 font-bold">Data</th>
                        <th className="px-4 py-3 font-bold">Membro</th>
                        <th className="px-4 py-3 font-bold">Horas</th>
                        <th className="px-4 py-3 font-bold">Projeto</th>
                        <th className="px-4 py-3 font-bold w-full">Descrição</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/50">
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-gray-500">Nenhum registro encontrado.</td>
                        </tr>
                      ) : (
                        filteredLogs.map(log => (
                          <tr key={log.id} className="hover:bg-white/[0.02] transition">
                            <td className="px-4 py-3 text-gray-300">
                              {new Date(log.log_date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                            </td>
                            <td className="px-4 py-3 font-medium text-white flex items-center gap-2">
                              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[8px] font-bold text-ohmega-dark flex-shrink-0 overflow-hidden">
                                {allUsers.find(u => u.id === log.user_id)?.avatar_url ? (
                                  <img src={allUsers.find(u => u.id === log.user_id)?.avatar_url!} alt="" className="w-full h-full object-cover" />
                                ) : log.user_name.charAt(0)}
                              </div>
                              {log.user_name}
                            </td>
                            <td className="px-4 py-3 text-ohmega-green font-bold">
                              {log.hours}h
                            </td>
                            <td className="px-4 py-3 text-gray-400 text-xs">
                              {log.projects?.title || 'Geral'}
                            </td>
                            <td className="px-4 py-3 text-gray-400 text-xs truncate max-w-xs md:max-w-md relative group">
                              {log.auto_estimated && <span className="inline-block w-2 h-2 rounded-full bg-yellow-400 mr-2" title="Estimativa Automática da IA" />}
                              {log.description}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Ranking Lateral (1/3) */}
            <div className="space-y-4">
              <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5">
                <h3 className="font-bold text-white flex items-center gap-2 mb-4">
                  <BarChart3 className="w-4 h-4 text-ohmega-green" /> Distribuição da Equipe
                </h3>
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                  {userStats.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center">Sem dados no período.</p>
                  ) : (
                    userStats.map((u, i) => {
                      const percentage = Math.round((u.hours / totalHours) * 100) || 0;
                      return (
                        <div key={u.id}>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm text-gray-300 font-medium truncate flex-1">{i + 1}. {u.name}</span>
                            <span className="text-sm text-ohmega-green font-bold">{u.hours.toFixed(1)}h</span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-ohmega-green to-emerald-500" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>

      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}

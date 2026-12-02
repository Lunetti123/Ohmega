import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import { chatCompletionWithHistory } from '../lib/openai';
import { getMotivationalMessage } from '../lib/funMessages';
import { changelog } from '../data/changelog';
import Sidebar from '../components/Sidebar';
import SimpleMarkdown from '../components/SimpleMarkdown';
import AuthErrorScreen from '../components/AuthErrorScreen';
import {
  Calendar as CalendarIcon, Bell, Search, Clock, Plus,
  ChevronLeft, ChevronRight, AlertCircle, CheckCircle, Menu,
  Users, TrendingUp, CheckCheck, FolderKanban, ListTodo, Sparkles, Loader2,
  Zap,
} from 'lucide-react';

const PRIORITY_CFG: Record<string, { label: string; color: string; dot: string }> = {
  alta:  { label: 'Alta',  color: 'text-red-400',    dot: 'bg-red-400' },
  media: { label: 'Média', color: 'text-yellow-400', dot: 'bg-yellow-400' },
  baixa: { label: 'Baixa', color: 'text-green-400',  dot: 'bg-green-400' },
};

const ECAT: Record<string, { emoji: string; color: string }> = {
  reuniao:        { emoji: '📋', color: '#3B82F6' },
  coffee:         { emoji: '☕', color: '#F59E0B' },
  prazo:          { emoji: '🔴', color: '#EF4444' },
  lab:            { emoji: '🔬', color: '#8B5CF6' },
  atividade:      { emoji: '⚡', color: '#10B981' },
  apresentacao:   { emoji: '🎤', color: '#EC4899' },
  entrega_projeto:{ emoji: '📦', color: '#F97316' },
  entrega_item:   { emoji: '📬', color: '#14B8A6' },
  oficina:        { emoji: '🔧', color: '#6366F1' },
  competicao:     { emoji: '🏆', color: '#EAB308' },
  social:         { emoji: '🎉', color: '#F43F5E' },
  prova:          { emoji: '📝', color: '#DC2626' },
  visita:         { emoji: '🏭', color: '#0EA5E9' },
  treinamento:    { emoji: '🎓', color: '#7C3AED' },
  manutencao:     { emoji: '🛠️', color: '#78716C' },
  geral:          { emoji: '📌', color: '#6B7280' },
};

function getStyle(ev: any) {
  const cat = ECAT[ev.event_type] ?? ECAT.geral;
  return { color: ev.custom_color || cat.color, emoji: ev.custom_emoji || cat.emoji };
}

function timeAgo(dateStr: string) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60)    return 'agora';
  if (diff < 3600)  return `há ${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)}h`;
  if (diff < 604800)return `há ${Math.floor(diff / 86400)}d`;
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

const ACTION_ICONS: Record<string, string> = {
  'Criou evento': '📅', 'Apagou evento': '🗑️', 'Alterou status': '🔄',
  'Marcou como concluído': '✅', 'Desmarcou conclusão': '↩️',
  'Atualizou perfil': '👤', 'Fez upload de avatar': '📸', 'Fez login': '🔐',
  'Criou comunicado': '📢', 'Apagou comunicado': '🗑️',
  'Adicionou item': '📦', 'Alterou role': '🛡️',
};

function getRoleColor(role: string) {
  switch (role) {
    case 'developer': return 'text-purple-400 bg-purple-400/10 border-purple-400/30';
    case 'admin':     return 'text-red-400 bg-red-400/10 border-red-400/30';
    case 'member':    return 'text-ohmega-green bg-ohmega-green/10 border-ohmega-green/30';
    default:          return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
  }
}

function getRoleName(role: string) {
  switch (role) {
    case 'developer': return 'Desenvolvedor';
    case 'admin':     return 'Administrador';
    case 'member':    return 'Integrante';
    default:          return 'Aguardando';
  }
}

export default function Dashboard() {
  const navigate = useNavigate();
  useDocumentTitle('Visão Geral');
  const [profile, setProfile]       = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [authError, setAuthError]   = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [rawEvents, setRawEvents]   = useState<any[]>([]);
  const [myEventMembers, setMyEventMembers] = useState<any[]>([]);
  const [allEventMembers, setAllEventMembers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs]   = useState<any[]>([]);
  const [activeProjectCount, setActiveProjectCount] = useState(0);
  const [projects, setProjects]     = useState<any[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [myTasks, setMyTasks]       = useState<any[]>([]);
  const [projectsMap, setProjectsMap] = useState<Record<string, string>>({});
  const [todayDigest, setTodayDigest] = useState('');
  const [digestLoading, setDigestLoading] = useState(false);
  const [allTodayLogs, setAllTodayLogs] = useState<any[]>([]);
  const [weeklyComparison, setWeeklyComparison] = useState<{ thisWeek: number; lastWeek: number } | null>(null);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  const load = useCallback(async () => {
    const authResult = await authenticateSession();
    if (authResult.status !== 'ok') {
      const errMsg = await handleFailedAuthSession(authResult, navigate);
      if (errMsg) setAuthError(errMsg);
      setLoading(false);
      return;
    }
    setAuthError(null);

    const { profile: up, userId } = authResult;
    setProfile(up);

    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const twoWeeksAgo = new Date(Date.now() - 14 * 86400000).toISOString();

    const [evRes, emRes, emMyRes, auditRes, membersRes, tasksRes, projRes, todayLogsRes] = await Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: true }),
      supabase.from('event_members').select('*'),
      supabase.from('event_members').select('*').eq('user_id', userId),
      supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(10),
      supabase.from('projects').select('id').eq('status', 'ativo'),
      supabase.from('project_tasks').select('*, projects(title)').neq('status', 'concluida').order('created_at', { ascending: false }),
      supabase.from('projects').select('id, title, start_date, end_date, status, priority, cover_color'),
      supabase.from('audit_log').select('user_name, action, details').gte('created_at', todayStart.toISOString()).order('created_at', { ascending: false }).limit(30),
    ]);

    // Comparação semanal: ações desta semana vs semana passada
    const { data: twoWeeksData } = await supabase
      .from('audit_log').select('created_at').eq('user_id', userId).gte('created_at', twoWeeksAgo);
    if (twoWeeksData) {
      const weekAgoDate = new Date(Date.now() - 7 * 86400000);
      const thisWeek = twoWeeksData.filter(r => new Date(r.created_at) >= weekAgoDate).length;
      const lastWeek = twoWeeksData.length - thisWeek;
      setWeeklyComparison({ thisWeek, lastWeek });
    }

    if (evRes.data) setRawEvents(evRes.data);
    if (emRes.data) setAllEventMembers(emRes.data);
    if (emMyRes.data) setMyEventMembers(emMyRes.data);
    if (auditRes.data) setAuditLogs(auditRes.data);
    if (membersRes.data) setActiveProjectCount(membersRes.data.length);

    if (tasksRes.data) {
      const assignedToMe = tasksRes.data.filter((t: any) =>
        t.assigned_to === userId ||
        (Array.isArray(t.assigned_users) && t.assigned_users.some((u: any) => u?.id === userId)),
      );
      setMyTasks(assignedToMe);
    }

    if (projRes.data) {
      const map: Record<string, string> = {};
      projRes.data.forEach((p: any) => { map[p.id] = p.title; });
      setProjectsMap(map);
      setProjects(projRes.data);
    }

    if (todayLogsRes.data) setAllTodayLogs(todayLogsRes.data);

    setLoading(false);
  }, [navigate]);

  useEffect(() => {
    load();

    // Realtime: atualiza feed de atividade ao vivo
    const channel = supabase
      .channel('dashboard-audit')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_log' }, payload => {
        setAuditLogs(prev => [payload.new as any, ...prev].slice(0, 10));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [load]);

  const expandRecurring = () => {
    const exp: any[] = [];
    const maxDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 0);
    const minDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    for (const ev of rawEvents) {
      if (!ev.recurrence_type || ev.recurrence_type === 'none') { exp.push(ev); continue; }
      const s = new Date(ev.event_date + 'T00:00:00');
      const e = ev.recurrence_end_date ? new Date(ev.recurrence_end_date + 'T00:00:00') : maxDate;
      let c = new Date(s), n = 0;
      while (c <= e && c <= maxDate && n < 200) {
        if (c >= minDate) exp.push({ ...ev, event_date: c.toISOString().split('T')[0], id: `${ev.id}_${c.toISOString().split('T')[0]}` });
        if (ev.recurrence_type === 'daily')    c.setDate(c.getDate() + 1);
        else if (ev.recurrence_type === 'weekly')   c.setDate(c.getDate() + 7);
        else if (ev.recurrence_type === 'biweekly') c.setDate(c.getDate() + 14);
        else if (ev.recurrence_type === 'monthly')  c.setMonth(c.getMonth() + 1);
        else break;
        n++;
      }
    }
    return exp;
  };

  // Gerar eventos virtuais dos projetos (mesma lógica do Agenda.tsx)
  const today       = new Date();
  const todayStr    = today.toISOString().split('T')[0];

  const projectEvents: any[] = useMemo(() => projects.flatMap(p => {
    const evs: any[] = [];
    const projDone = p.status === 'concluido';
    const projCancelled = p.status === 'cancelado';

    if (p.end_date) evs.push({
      id: `proj_end_${p.id}`,
      title: p.title,
      event_date: p.end_date,
      event_type: 'entrega_projeto',
      custom_emoji: '📦',
      custom_color: p.cover_color ?? '#F97316',
      priority: p.priority ?? 'media',
      status: projDone ? 'concluido' : projCancelled ? 'cancelado' : 'pendente',
      _isProject: true,
      _projectId: p.id,
      created_by_name: 'Projeto',
      recurrence_type: 'none',
    });

    if (p.start_date && p.start_date !== p.end_date) {
      const startPassed = p.start_date < todayStr;
      evs.push({
        id: `proj_start_${p.id}`,
        title: `Início: ${p.title}`,
        event_date: p.start_date,
        event_type: 'atividade',
        custom_emoji: '🚀',
        custom_color: p.cover_color ?? '#10B981',
        priority: p.priority ?? 'media',
        status: projCancelled ? 'cancelado' : startPassed ? 'concluido' : 'pendente',
        _isProject: true,
        _projectId: p.id,
        created_by_name: 'Projeto',
        recurrence_type: 'none',
      });
    }
    return evs;
  }), [projects, todayStr]);

  const allEvents   = [...expandRecurring(), ...projectEvents];
  const year        = currentDate.getFullYear();
  const month       = currentDate.getMonth();
  const moNames     = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const fd          = new Date(year, month, 1).getDay();
  const dm          = new Date(year, month + 1, 0).getDate();
  const isToday     = (d: number) => d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  const getDayEvs   = (d: number) => {
    const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return allEvents.filter(e => e.event_date === ds);
  };

  const sortedFuture = useMemo(
    () => [...rawEvents].filter(e => e.event_date >= todayStr).sort((a, b) => a.event_date.localeCompare(b.event_date)),
    [rawEvents, todayStr],
  );
  const nextEvent = sortedFuture[0];
  const fmtTime   = (t: string | null) => t ? t.substring(0, 5) : '';

  // Métricas (memoizadas para não recalcular a cada render)
  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;

  const eventsThisMonth = useMemo(
    () => allEvents.filter(e => e.event_date?.startsWith(monthStr)).length,
    [allEvents, monthStr],
  );

  // Combina rawEvents + projectEvents para contagem de atrasados
  const allTrackableEvents = useMemo(
    () => [...rawEvents, ...projectEvents],
    [rawEvents, projectEvents],
  );

  const overdueEvents = useMemo(
    () => allTrackableEvents.filter(e => e.event_date < todayStr && e.status !== 'concluido' && e.status !== 'cancelado').length,
    [allTrackableEvents, todayStr],
  );

  const myPending = useMemo(
    () => myEventMembers.filter(em => !em.completed),
    [myEventMembers],
  );

  // Minha agenda: eventos dos quais faço parte e que ainda não ocorreram
  const myUpcomingEvents = useMemo(() => {
    const ids = new Set(myEventMembers.filter(em => !em.completed).map(em => em.event_id));
    return rawEvents
      .filter(e => ids.has(e.id) && e.event_date >= todayStr)
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
      .slice(0, 5);
  }, [myEventMembers, rawEvents, todayStr]);

  const getProgress = useCallback((evId: string) => {
    const mems = allEventMembers.filter(m => m.event_id === evId);
    if (!mems.length) return null;
    const done = mems.filter(m => m.completed).length;
    return { done, total: mems.length, pct: Math.round(done / mems.length * 100) };
  }, [allEventMembers]);

  const generateDigest = useCallback(async () => {
    if (digestLoading || allTodayLogs.length === 0) return;
    setDigestLoading(true);
    setTodayDigest('');
    try {
      const summary = allTodayLogs.map(l => `- ${l.user_name} → ${l.action}${l.details ? ` (${l.details})` : ''}`).join('\n');
      const { content } = await chatCompletionWithHistory([
        { role: 'system', content: 'Você é o assistente do Projeto Ohmega (UFMT Engenharia Elétrica). Seja conciso e use linguagem descontraída mas profissional.' },
        { role: 'user', content: `Resuma em 3-4 linhas curtas o que aconteceu hoje no sistema com base nestes logs de auditoria:\n${summary}\n\nSeja direto, destaque o que foi mais relevante. Use bullet points se necessário.` },
      ], 300);
      setTodayDigest(content);
    } catch {
      setTodayDigest('Não foi possível gerar o resumo agora.');
    } finally {
      setDigestLoading(false);
    }
  }, [allTodayLogs, digestLoading]);

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Energizando o sistema...</p>
    </div>
  );

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setLoading(true);
        setAuthError(null);
        load();
      }}
      onBackToLogin={async () => {
        await signOutClean();
        navigate('/login?reason=network_error');
      }}
    />
  );

  const roleName = getRoleName(profile?.role);

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(p => !p)} active="dashboard" profile={profile} />

      <main className="flex-1 flex flex-col min-h-screen overflow-y-auto bg-[#121212]">
        {/* Header */}
        <header className="h-16 md:h-20 bg-[#161616]/80 backdrop-blur-md border-b border-gray-800 flex items-center justify-between px-4 md:px-8 sticky top-0 z-10 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center bg-[#121212] border border-gray-700 rounded-lg px-4 py-2 w-48 md:w-80 focus-within:border-ohmega-green transition">
              <Search className="w-4 h-4 text-gray-500 flex-shrink-0" />
              <input type="text" placeholder="Pesquisar eventos..." className="bg-transparent border-none text-white px-3 w-full outline-none text-sm" />
            </div>
          </div>
          <div className="flex items-center gap-3 md:gap-5">
            <div className="relative">
              <button
                onClick={() => setShowNotifPanel(p => !p)}
                className="relative text-gray-400 hover:text-white transition active:scale-90"
              >
                <Bell className="w-6 h-6" />
                {overdueEvents > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] flex items-center justify-center font-bold border-2 border-[#161616]">
                    {overdueEvents > 9 ? '9+' : overdueEvents}
                  </span>
                )}
              </button>
              {showNotifPanel && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setShowNotifPanel(false)} />
                  <div className="absolute right-0 top-10 z-30 w-80 bg-[#1a1a1a] border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-[#161616]">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-400" />
                        <span className="text-sm font-bold text-white">Notificações</span>
                      </div>
                      {overdueEvents > 0 && (
                        <span className="text-[10px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                          {overdueEvents} em atraso
                        </span>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {overdueEvents === 0 ? (
                        <div className="py-8 text-center">
                          <CheckCircle className="w-8 h-8 mx-auto mb-2 text-ohmega-green opacity-60" />
                          <p className="text-sm text-gray-500">Tudo em dia! Sem atrasos. ✅</p>
                        </div>
                      ) : (
                        <div className="p-2 space-y-1">
                          {allTrackableEvents
                            .filter(e => e.event_date < todayStr && e.status !== 'concluido' && e.status !== 'cancelado')
                            .sort((a, b) => b.event_date.localeCompare(a.event_date))
                            .map(ev => {
                              const s = getStyle(ev);
                              const daysLate = Math.floor((new Date(todayStr).getTime() - new Date(ev.event_date + 'T00:00:00').getTime()) / 86400000);
                              return (
                                <button
                                  key={ev.id}
                                  onClick={() => { setShowNotifPanel(false); navigate('/agenda'); }}
                                  style={{ borderLeftColor: s.color }}
                                  className="w-full text-left p-3 rounded-xl bg-[#121212] border border-gray-800 border-l-4 hover:bg-[#222] transition group"
                                >
                                  <p className="text-xs font-bold text-white truncate group-hover:text-ohmega-green transition">{s.emoji} {ev.title}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[10px] text-gray-500 capitalize">
                                      {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                                    </span>
                                    <span className="text-[10px] font-bold text-red-400">
                                      {daysLate === 1 ? '1 dia' : `${daysLate} dias`} de atraso
                                    </span>
                                  </div>
                                </button>
                              );
                            })
                          }
                        </div>
                      )}
                    </div>
                    <div className="border-t border-gray-800 p-2">
                      <button
                        onClick={() => { setShowNotifPanel(false); navigate('/agenda'); }}
                        className="w-full text-center text-xs text-gray-500 hover:text-ohmega-green transition py-1.5 font-medium"
                      >
                        Abrir Agenda →
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-3 pl-5 border-l border-gray-700 hover:opacity-80 transition-opacity cursor-pointer group"
            >
              <div className="text-right hidden md:block">
                <p className="text-sm font-bold capitalize group-hover:text-ohmega-green transition-colors">{profile?.name || 'Membro'}</p>
                <div className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase border mt-0.5 ${getRoleColor(profile?.role)}`}>{roleName}</div>
              </div>
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center font-bold text-ohmega-dark overflow-hidden shadow-[0_0_10px_rgba(0,255,163,0.3)] group-hover:shadow-[0_0_20px_rgba(0,255,163,0.5)] transition-shadow">
                {profile?.avatar_url
                  ? <img src={profile.avatar_url} alt="Perfil" loading="eager" className="w-full h-full object-cover" />
                  : <span className="text-lg">{profile?.name?.charAt(0).toUpperCase() || 'U'}</span>}
              </div>
            </button>
          </div>
        </header>

        <div className="p-4 md:p-8 space-y-6 md:space-y-8">
          {profile?.role === 'public' ? (
            <div className="bg-yellow-900/20 border border-yellow-700/50 p-8 rounded-2xl text-yellow-500 flex flex-col items-center justify-center text-center mt-10 animate-fade-in-up">
              <Users className="w-16 h-16 mb-4 opacity-80" />
              <h2 className="text-2xl font-bold mb-2">Conta em Análise</h2>
              <p className="max-w-xl text-gray-400">Seu cadastro foi recebido! Aguarde a aprovação de um Desenvolvedor ou Administrador para acessar o sistema.</p>
            </div>
          ) : (
            <>
              {/* Heading */}
              <div className="flex justify-between items-start md:items-end animate-fade-in-up gap-3">
                <div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    Painel de Controle
                  </h1>
                  <p className="text-gray-400 mt-1 text-sm md:text-base">Olá, <span className="text-ohmega-green font-bold">{profile?.name?.split(' ')[0] || 'parceiro'}</span> — confira o que está rolando. ⚡</p>
                </div>
                <button
                  onClick={() => navigate('/agenda')}
                  className="flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 bg-ohmega-green text-ohmega-dark font-bold rounded-xl hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] transition-all hover:scale-105 active:scale-95 text-sm flex-shrink-0"
                >
                  <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Criar Evento</span>
                </button>
              </div>

              {/* Progresso semanal */}
              {weeklyComparison && (
                <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-5 animate-fade-in-up">
                  <div className="p-3 rounded-xl bg-ohmega-green/10 border border-ohmega-green/20 flex-shrink-0">
                    <TrendingUp className="w-5 h-5 text-ohmega-green" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Sua atividade esta semana</p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-2xl font-extrabold text-white">{weeklyComparison.thisWeek}</span>
                      <span className="text-sm text-gray-500">ações</span>
                      {weeklyComparison.lastWeek > 0 && (
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${weeklyComparison.thisWeek >= weeklyComparison.lastWeek ? 'text-ohmega-green bg-ohmega-green/10' : 'text-red-400 bg-red-400/10'}`}>
                          {weeklyComparison.thisWeek >= weeklyComparison.lastWeek ? '↑' : '↓'} {Math.abs(weeklyComparison.thisWeek - weeklyComparison.lastWeek)} vs semana passada
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Métricas */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children animate-fade-in-up">
                <MetricCard
                  label="Eventos este mês"
                  value={eventsThisMonth}
                  icon={<CalendarIcon className="w-5 h-5 text-blue-400" />}
                  iconBg="bg-blue-500/10 border-blue-500/20"
                  color="text-blue-400"
                />
                <MetricCard
                  label="Próximos eventos"
                  value={sortedFuture.length}
                  icon={<Clock className="w-5 h-5 text-purple-400" />}
                  iconBg="bg-purple-500/10 border-purple-500/20"
                  color="text-purple-400"
                />
                <MetricCard
                  label="Atrasados"
                  value={overdueEvents}
                  icon={<AlertCircle className="w-5 h-5 text-red-400" />}
                  iconBg="bg-red-500/10 border-red-500/20"
                  color={overdueEvents > 0 ? 'text-red-400' : 'text-gray-400'}
                  alert={overdueEvents > 0}
                  tooltip="Eventos da agenda com data passada que ainda não foram concluídos ou cancelados."
                />
                <MetricCard
                  label="Projetos ativos"
                  value={activeProjectCount}
                  icon={<FolderKanban className="w-5 h-5 text-purple-400" />}
                  iconBg="bg-purple-500/10 border-purple-500/20"
                  color="text-purple-400"
                />
              </div>

              {/* Próximo evento + Minha agenda */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
                {/* Próximo Evento */}
                <div className="lg:col-span-2 bg-gradient-to-br from-[#1e1e1e] to-[#161616] border border-gray-800 rounded-2xl p-6 shadow-xl relative overflow-hidden group hover:border-gray-700 transition">
                  <div className="absolute right-0 bottom-0 opacity-[0.06] translate-x-4 translate-y-4 pointer-events-none">
                    <CalendarIcon className="w-52 h-52 text-ohmega-green" />
                  </div>
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-full bg-ohmega-green/15 flex items-center justify-center border border-ohmega-green/25">
                      <Clock className="w-4 h-4 text-ohmega-green" />
                    </div>
                    <h4 className="text-gray-400 font-bold uppercase tracking-wider text-xs">Próximo Evento</h4>
                  </div>
                  {nextEvent ? (() => {
                    const s = getStyle(nextEvent);
                    return (
                      <>
                        <h3 className="text-2xl font-extrabold text-white mb-2">{s.emoji} {nextEvent.title}</h3>
                        <div className="flex gap-3 text-sm items-center mb-6 flex-wrap">
                          <span className="font-semibold bg-[#121212] px-3 py-1 rounded-lg border border-gray-800 capitalize" style={{ color: s.color }}>
                            {new Date(nextEvent.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                          </span>
                          {nextEvent.start_time && (
                            <span className="text-gray-400">{fmtTime(nextEvent.start_time)}{nextEvent.end_time ? ` às ${fmtTime(nextEvent.end_time)}` : ''}</span>
                          )}
                        </div>
                        <button
                          onClick={() => navigate('/agenda')}
                          className="px-5 py-2 bg-transparent border border-ohmega-green text-ohmega-green font-bold rounded-lg hover:bg-ohmega-green hover:text-ohmega-dark transition-all group-hover:shadow-[0_0_14px_rgba(0,255,163,0.3)] active:scale-95"
                        >
                          Ver na Agenda →
                        </button>
                      </>
                    );
                  })() : (
                    <div>
                      <h3 className="text-xl font-bold text-gray-500 mb-4">Nenhum evento agendado</h3>
                      <button onClick={() => navigate('/agenda')} className="px-5 py-2 bg-ohmega-green text-ohmega-dark font-bold rounded-lg hover:bg-emerald-400 transition active:scale-95">
                        Ir para Agenda →
                      </button>
                    </div>
                  )}
                </div>

                {/* Minha Agenda */}
                <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl hover:border-gray-700 transition">
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircle className="w-4 h-4 text-ohmega-green" />
                    <h4 className="font-bold text-sm uppercase tracking-wider text-gray-400">Minha Agenda</h4>
                    {myPending.length > 0 && (
                      <span className="ml-auto text-xs font-bold text-ohmega-green bg-ohmega-green/10 px-2 py-0.5 rounded-full border border-ohmega-green/20">
                        {myPending.length} pendente{myPending.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  {myUpcomingEvents.length === 0 ? (
                    <p className="text-gray-600 text-sm text-center py-6">Nenhum evento atribuído a você. 🎯</p>
                  ) : (
                    <div className="space-y-2">
                      {myUpcomingEvents.map(ev => {
                        const s = getStyle(ev);
                        const prog = getProgress(ev.id);
                        return (
                          <div
                            key={ev.id}
                            onClick={() => navigate('/agenda')}
                            style={{ borderLeftColor: s.color }}
                            className="p-2.5 rounded-lg bg-[#121212] border border-gray-800 border-l-4 hover:bg-[#1a1a1a] transition cursor-pointer group"
                          >
                            <p className="font-bold text-xs text-white truncate group-hover:text-ohmega-green transition">{s.emoji} {ev.title}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5 capitalize">
                              {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                              {ev.start_time && ` • ${fmtTime(ev.start_time)}`}
                            </p>
                            {prog && (
                              <div className="mt-1.5 w-full bg-gray-800 rounded-full h-1">
                                <div className="h-1 rounded-full transition-all" style={{ width: `${prog.pct}%`, backgroundColor: s.color }} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Calendário + Feed de Atividade */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fade-in-up">
                {/* Calendário */}
                <div className="xl:col-span-2 bg-[#161616] border border-gray-800 rounded-2xl shadow-xl overflow-hidden">
                  <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#1a1a1a]">
                    <div>
                      <h3 className="text-lg font-bold text-white">Agenda • {moNames[month]} {year}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">Clique num dia para abrir a Agenda.</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all active:scale-90 hover:scale-105">
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 bg-[#121212] border border-gray-700 rounded-lg text-xs font-bold hover:bg-gray-800 hover:text-ohmega-green transition-all">
                        Hoje
                      </button>
                      <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all active:scale-90 hover:scale-105">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 bg-[#121212] border-b border-gray-800">
                    {['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d => (
                      <div key={d} className="py-2.5 text-center text-[10px] font-bold text-gray-600 uppercase tracking-wider border-r border-gray-800 last:border-0">{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 auto-rows-[90px]">
                    {Array.from({ length: fd }, (_, i) => (
                      <div key={`e-${i}`} className="bg-[#0e0e0e] border-b border-r border-gray-800/30" />
                    ))}
                    {Array.from({ length: dm }, (_, i) => {
                      const d = i + 1;
                      const dayEvs = getDayEvs(d);
                      return (
                        <div
                          key={d}
                          onClick={() => navigate('/agenda')}
                          className={[
                            'p-1.5 border-b border-r border-gray-800/50 hover:bg-[#1e1e1e] transition-colors cursor-pointer flex flex-col group',
                            isToday(d) ? 'bg-ohmega-green/5 ring-1 ring-inset ring-ohmega-green/30' : '',
                          ].join(' ')}
                        >
                          <div className={`text-right text-xs mb-1 font-medium ${isToday(d) ? 'font-black text-ohmega-green' : 'text-gray-500'}`}>{d}</div>
                          {dayEvs.slice(0, 2).map(ev => {
                            const s = getStyle(ev);
                            return (
                              <div
                                key={ev.id}
                                style={{ borderLeftColor: s.color, background: s.color + '18' }}
                                className="text-[9px] font-bold text-white/80 border-l-2 px-1 py-0.5 mb-0.5 rounded-r truncate"
                              >
                                {s.emoji} {ev.title}
                              </div>
                            );
                          })}
                          {dayEvs.length > 2 && <span className="text-[8px] text-gray-600 font-bold">+{dayEvs.length - 2}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Feed de Atividade */}
                <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl overflow-hidden flex flex-col">
                  <div className="flex items-center gap-2 mb-4 flex-shrink-0">
                    <TrendingUp className="w-4 h-4 text-purple-400" />
                    <h4 className="font-bold text-sm uppercase tracking-wider text-gray-400">Atividade Recente</h4>
                  </div>
                  <div className="space-y-3 overflow-y-auto flex-1">
                    {auditLogs.length === 0 && (
                      <p className="text-gray-600 text-sm text-center py-8">Nenhuma atividade registrada ainda.</p>
                    )}
                    {auditLogs.map(log => (
                      <div key={log.id} className="flex items-start gap-3 group">
                        <div className="w-8 h-8 rounded-full bg-[#121212] border border-gray-800 flex items-center justify-center text-sm flex-shrink-0 group-hover:border-gray-700 transition">
                          {ACTION_ICONS[log.action] ?? '📝'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-white leading-snug">
                            <span className="font-bold text-gray-300">{log.user_name}</span>
                            {' '}<span className="text-gray-500">{log.action?.toLowerCase()}</span>
                          </p>
                          {log.details && <p className="text-[10px] text-gray-600 mt-0.5 truncate">{log.details}</p>}
                        </div>
                        <span className="text-[10px] text-gray-700 flex-shrink-0 whitespace-nowrap mt-0.5">{timeAgo(log.created_at)}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => navigate('/auditoria')}
                    className="mt-4 text-xs text-gray-500 hover:text-ohmega-green transition text-center pt-3 border-t border-gray-800 flex-shrink-0"
                  >
                    Ver auditoria completa →
                  </button>
                </div>
              </div>

              {/* Eventos Atrasados */}
              {overdueEvents > 0 && (
                <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5 animate-fade-in-up">
                  <div className="flex items-center gap-3 mb-4">
                    <AlertCircle className="w-5 h-5 text-red-400" />
                    <h4 className="font-bold text-red-400">Eventos em Atraso ({overdueEvents})</h4>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {allTrackableEvents
                      .filter(e => e.event_date < todayStr && e.status !== 'concluido' && e.status !== 'cancelado')
                      .slice(0, 6)
                      .map(ev => {
                        const s = getStyle(ev);
                        return (
                          <div
                            key={ev.id}
                            onClick={() => navigate('/agenda')}
                            style={{ borderLeftColor: s.color }}
                            className="p-3 rounded-xl bg-[#1a1a1a] border border-red-500/15 border-l-4 hover:bg-[#222] transition cursor-pointer"
                          >
                            <p className="font-bold text-sm text-white truncate">{s.emoji} {ev.title}</p>
                            <p className="text-xs text-red-400 mt-1">
                              {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Próximos eventos resumo */}
              {sortedFuture.length > 0 && (
                <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
                  <div className="flex justify-between items-center mb-5">
                    <div className="flex items-center gap-2">
                      <CheckCheck className="w-5 h-5 text-ohmega-green" />
                      <h4 className="font-bold text-white">Próximos Eventos</h4>
                    </div>
                    <button onClick={() => navigate('/agenda')} className="text-xs text-gray-500 hover:text-ohmega-green transition">
                      Ver todos →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {sortedFuture.slice(0, 6).map(ev => {
                      const s = getStyle(ev);
                      const prog = getProgress(ev.id);
                      return (
                        <div
                          key={ev.id}
                          onClick={() => navigate('/agenda')}
                          style={{ borderTopColor: s.color }}
                          className="p-4 rounded-xl bg-[#121212] border border-gray-800 border-t-2 hover:bg-[#1a1a1a] transition cursor-pointer group"
                        >
                          <p className="font-bold text-sm text-white group-hover:text-ohmega-green transition truncate">{s.emoji} {ev.title}</p>
                          <p className="text-xs text-gray-500 mt-1 capitalize">
                            {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}
                            {ev.start_time && ` • ${fmtTime(ev.start_time)}`}
                          </p>
                          {prog && (
                            <div className="mt-2 w-full bg-gray-800 rounded-full h-1">
                              <div className="h-1 rounded-full" style={{ width: `${prog.pct}%`, backgroundColor: s.color }} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Minhas Tarefas Cross-Projeto */}
              <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
                <div className="flex justify-between items-center mb-5">
                  <div className="flex items-center gap-2">
                    <ListTodo className="w-5 h-5 text-ohmega-green" />
                    <h4 className="font-bold text-white">Minhas Tarefas</h4>
                    {myTasks.length > 0 && (
                      <span className="text-xs font-bold text-ohmega-green bg-ohmega-green/10 border border-ohmega-green/20 px-2 py-0.5 rounded-full">
                        {myTasks.length} pendente{myTasks.length !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <button onClick={() => navigate('/projetos')} className="text-xs text-gray-500 hover:text-ohmega-green transition">
                    Ver projetos →
                  </button>
                </div>
                {myTasks.length === 0 ? (
                  <div className="text-center py-8 text-gray-600">
                    <ListTodo className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-bold">Nenhuma tarefa atribuída a você</p>
                    <p className="text-xs mt-1">Bora pegar algumas tarefas nos projetos! ⚡</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {myTasks.slice(0, 6).map(task => {
                      const prio = PRIORITY_CFG[task.priority] ?? PRIORITY_CFG.media;
                      const projectTitle = task.projects?.title ?? projectsMap[task.project_id] ?? 'Projeto';
                      const statusColors: Record<string, string> = {
                        pendente:     'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
                        em_andamento: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
                        revisao:      'text-purple-400 bg-purple-500/10 border-purple-500/20',
                      };
                      const statusLabels: Record<string, string> = {
                        pendente: 'Pendente', em_andamento: 'Em andamento', revisao: 'Revisão',
                      };
                      return (
                        <div key={task.id}
                          onClick={() => navigate(`/projetos/${task.project_id}`)}
                          className="p-4 rounded-xl bg-[#121212] border border-gray-800 hover:border-gray-700 hover:bg-[#1a1a1a] transition cursor-pointer group">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <p className="font-bold text-sm text-white group-hover:text-ohmega-green transition truncate flex-1">{task.title}</p>
                            <span className={`flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border flex-shrink-0 ${statusColors[task.status] ?? 'text-gray-400 bg-gray-800 border-gray-700'}`}>
                              {statusLabels[task.status] ?? task.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-gray-600 truncate mb-2">{projectTitle}</p>
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${prio.dot}`} />
                            <span className={`text-[10px] font-bold ${prio.color}`}>{prio.label}</span>
                            {task.due_date && (
                              <span className="text-[10px] text-gray-600 ml-auto">
                                {new Date(task.due_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* O que aconteceu hoje — IA */}
              <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center">
                      <span className="text-ohmega-green font-black text-sm" style={{ fontFamily: 'serif' }}>Ω</span>
                    </div>
                    <h4 className="font-bold text-white">O que aconteceu hoje?</h4>
                    <span className="text-[10px] text-ohmega-green bg-ohmega-green/10 border border-ohmega-green/20 px-2 py-0.5 rounded-full font-bold">IA</span>
                  </div>
                  <button onClick={generateDigest} disabled={digestLoading || allTodayLogs.length === 0}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-ohmega-green/30 text-ohmega-green text-xs font-bold hover:bg-ohmega-green/10 transition active:scale-95 disabled:opacity-40">
                    {digestLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {digestLoading ? 'Gerando...' : 'Gerar resumo'}
                  </button>
                </div>
                {allTodayLogs.length === 0 ? (
                  <p className="text-gray-600 text-sm text-center py-4">Nenhuma atividade registrada hoje ainda.</p>
                ) : todayDigest ? (
                  <div className="bg-[#121212] border border-gray-800 rounded-xl p-4">
                    <SimpleMarkdown text={todayDigest} />
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-gray-600 text-sm">
                      {allTodayLogs.length} ação{allTodayLogs.length !== 1 ? 'ões' : ''} hoje.{' '}
                      <button onClick={generateDigest} className="text-ohmega-green hover:underline">Clique em "Gerar resumo"</button> para ver o que rolou.
                    </p>
                  </div>
                )}
              </div>

              {/* Última Atualização do Sistema */}
              {(() => {
                const latest = changelog[0];
                if (!latest) return null;
                const fmtDate = new Date(latest.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
                return (
                  <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-ohmega-green" />
                        <h4 className="font-bold text-white">Última Atualização</h4>
                      </div>
                      <span className="text-[10px] font-bold text-ohmega-green bg-ohmega-green/10 border border-ohmega-green/20 px-2.5 py-1 rounded-full">
                        v{latest.version}
                      </span>
                    </div>
                    <div className="bg-[#121212] border border-gray-800 rounded-xl p-4">
                      <p className="text-sm font-bold text-white">{latest.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{latest.description}</p>
                      <p className="text-[10px] text-gray-600 mt-2">Firmware atualizado em {fmtDate} ⚡</p>
                    </div>
                    <p className="text-[11px] text-gray-600 mt-3 italic text-center">{getMotivationalMessage()}</p>
                    <button
                      onClick={() => navigate('/atualizacoes')}
                      className="w-full mt-3 text-xs text-gray-500 hover:text-ohmega-green transition py-1.5 font-medium"
                    >
                      Ver todas as atualizações →
                    </button>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </main>
    </div>
  );
}



function MetricCard({ label, value, icon, iconBg, color, alert = false, tooltip }: any) {
  return (
    <div className={`relative group bg-[#161616] border rounded-2xl p-5 shadow-xl flex items-center gap-4 hover:border-gray-700 transition-all hover:scale-[1.02] animate-fade-in-up ${alert ? 'border-red-500/25' : 'border-gray-800'}`}>
      <div className={`p-3 rounded-xl border flex-shrink-0 ${iconBg}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">{label}</p>
        <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
      </div>
      {tooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0e0e0e] border border-gray-700 rounded-xl text-xs text-gray-300 w-56 text-center shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 leading-relaxed">
          {tooltip}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-700" />
        </div>
      )}
    </div>
  );
}

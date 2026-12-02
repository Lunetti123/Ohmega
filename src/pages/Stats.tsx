import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import { TrendingUp, Zap, Users, MessageSquare, Clock, DollarSign, BarChart3, Cpu, Menu, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

function StatCard({ label, value, sub, color, bg, icon }: any) {
  return (
    <div className={`border rounded-2xl p-5 flex items-center gap-4 hover:scale-[1.02] transition-all animate-fade-in-up ${bg}`}>
      {icon && <div className={`p-3 rounded-xl border flex-shrink-0 ${bg}`}>{icon}</div>}
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">{label}</p>
        <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
        {sub && <p className="text-xs text-gray-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function Stats() {
  const nav = useNavigate();
  useDocumentTitle('Estatísticas');
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [sidebar, setSidebar] = useState(() => window.innerWidth >= 768);

  const [usage, setUsage] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [msgCounts, setMsgCounts] = useState({ user: 0, assistant: 0 });

  useEffect(() => {
    let active = true;
    authenticateSession({ allowedRoles: ['developer'] }).then(async (authResult) => {
      if (!active) return;
      if (authResult.status !== 'ok') {
        const errMsg = await handleFailedAuthSession(authResult, nav);
        if (active && errMsg) setAuthError(errMsg);
        if (active) setLoading(false);
        return;
      }
      setAuthError(null);
      setProfile(authResult.profile);

      const [usageRes, sessionsRes, userMsgsRes, asMsgsRes] = await Promise.all([
        supabase.from('ai_usage').select('*').order('created_at', { ascending: false }),
        supabase.from('ai_sessions').select('*').order('created_at', { ascending: false }),
        supabase.from('ai_messages').select('id', { count: 'exact' }).eq('role', 'user'),
        supabase.from('ai_messages').select('id', { count: 'exact' }).eq('role', 'assistant'),
      ]);

      if (active) {
        if (usageRes.data) setUsage(usageRes.data);
        if (sessionsRes.data) setSessions(sessionsRes.data);
        setMsgCounts({
          user: userMsgsRes.count ?? 0,
          assistant: asMsgsRes.count ?? 0,
        });
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [nav, retryTick]);

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Calculando os circuitos...</p>
    </div>
  );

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

  // Métricas computadas
  const now = new Date();
  const todayStr = now.toDateString();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);
  const monthAgo = new Date(now.getTime() - 30 * 86400000);

  const totalTokens = usage.reduce((s, u) => s + (u.tokens_input ?? 0) + (u.tokens_output ?? 0), 0);
  const tokensToday = usage.filter(u => new Date(u.created_at).toDateString() === todayStr)
    .reduce((s, u) => s + (u.tokens_input ?? 0) + (u.tokens_output ?? 0), 0);
  const tokensWeek = usage.filter(u => new Date(u.created_at) >= weekAgo)
    .reduce((s, u) => s + (u.tokens_input ?? 0) + (u.tokens_output ?? 0), 0);
  const tokensMonth = usage.filter(u => new Date(u.created_at) >= monthAgo)
    .reduce((s, u) => s + (u.tokens_input ?? 0) + (u.tokens_output ?? 0), 0);

  const totalTokensIn = usage.reduce((s, u) => s + (u.tokens_input ?? 0), 0);
  const totalTokensOut = usage.reduce((s, u) => s + (u.tokens_output ?? 0), 0);
  const costUSD = (totalTokensIn * 0.00000015 + totalTokensOut * 0.0000006).toFixed(4);

  const sessionsActive7d = sessions.filter(s => new Date(s.updated_at) >= weekAgo).length;
  const avgTokensPerSession = sessions.length > 0 ? Math.round(totalTokens / sessions.length) : 0;

  // Top usuários por tokens
  const byUser: Record<string, number> = {};
  usage.forEach(u => {
    byUser[u.user_name] = (byUser[u.user_name] ?? 0) + (u.tokens_input ?? 0) + (u.tokens_output ?? 0);
  });
  const topUsers = Object.entries(byUser).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Hora de pico
  const byHour: Record<number, number> = {};
  usage.forEach(u => {
    const h = new Date(u.created_at).getHours();
    byHour[h] = (byHour[h] ?? 0) + 1;
  });
  const peakHour = Object.entries(byHour).sort((a, b) => b[1] - a[1])[0];

  // Contextos
  const byContext: Record<string, number> = {};
  usage.forEach(u => {
    byContext[u.context_type] = (byContext[u.context_type] ?? 0) + 1;
  });

  // Projetos com mais IA
  const byProject: Record<string, number> = {};
  usage.filter(u => u.context_type === 'project' && u.context_id).forEach(u => {
    byProject[u.context_id] = (byProject[u.context_id] ?? 0) + 1;
  });
  const topProjects = Object.entries(byProject).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const maxUserTokens = topUsers[0]?.[1] ?? 1;
  const maxHourCount = Math.max(...Object.values(byHour), 1);

  function exportExcel() {
    const rows = usage.map(u => ({
      'Data/Hora': new Date(u.created_at).toLocaleString('pt-BR'),
      'Usuário': u.user_name ?? '—',
      'Tokens Input': u.tokens_input ?? 0,
      'Tokens Output': u.tokens_output ?? 0,
      'Total Tokens': (u.tokens_input ?? 0) + (u.tokens_output ?? 0),
      'Contexto': u.context_type ?? '—',
      'Custo USD': ((u.tokens_input ?? 0) * 0.00000015 + (u.tokens_output ?? 0) * 0.0000006).toFixed(6),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stats IA');
    XLSX.writeFile(wb, `stats-ia-ohmega-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="stats" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="p-4 md:p-8 max-w-6xl mx-auto">

          {/* Header */}
          <div className="mb-6 md:mb-8 animate-fade-in-up flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-ohmega-green" />
                  </div>
                  Stats da IA
                </h1>
                <p className="text-gray-400 mt-1 text-sm">Métricas de uso do assistente IA — acesso restrito ao desenvolvedor.</p>
              </div>
            </div>
            <button
              onClick={exportExcel}
              className="flex items-center gap-2 px-4 py-2 bg-ohmega-green/10 border border-ohmega-green/20 text-ohmega-green hover:bg-ohmega-green/20 rounded-xl text-sm font-medium transition-colors"
              aria-label="Exportar dados em Excel"
            >
              <Download className="w-4 h-4" />
              Exportar Excel
            </button>
          </div>

          {/* Tokens */}
          <h2 className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Zap className="w-3.5 h-3.5" />Tokens
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Hoje"        value={tokensToday.toLocaleString('pt-BR')} color="text-ohmega-green" bg="bg-ohmega-green/10 border-ohmega-green/20" icon={<Zap className="w-5 h-5 text-ohmega-green" />} />
            <StatCard label="Esta semana" value={tokensWeek.toLocaleString('pt-BR')}  color="text-blue-400"     bg="bg-blue-500/10 border-blue-500/20"         icon={<Zap className="w-5 h-5 text-blue-400" />} />
            <StatCard label="Este mês"    value={tokensMonth.toLocaleString('pt-BR')} color="text-purple-400"   bg="bg-purple-500/10 border-purple-500/20"     icon={<Zap className="w-5 h-5 text-purple-400" />} />
            <StatCard label="Total"       value={totalTokens.toLocaleString('pt-BR')} color="text-white"        bg="bg-gray-800/40 border-gray-700"            icon={<Zap className="w-5 h-5 text-gray-400" />} />
          </div>

          {/* Custo + Sessões */}
          <h2 className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-3 flex items-center gap-2">
            <BarChart3 className="w-3.5 h-3.5" />Sessões & Custo
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Custo estimado/mês"  value={`$${(Number(costUSD) / Math.max(totalTokens, 1) * tokensMonth).toFixed(4)}`} sub="USD (gpt-4o)" color="text-yellow-400" bg="bg-yellow-500/10 border-yellow-500/20" icon={<DollarSign className="w-5 h-5 text-yellow-400" />} />
            <StatCard label="Custo total"          value={`$${costUSD}`}                          sub="USD estimado"      color="text-orange-400" bg="bg-orange-500/10 border-orange-500/20" icon={<DollarSign className="w-5 h-5 text-orange-400" />} />
            <StatCard label="Sessões iniciadas"    value={sessions.length}                        color="text-blue-400"   bg="bg-blue-500/10 border-blue-500/20"         icon={<MessageSquare className="w-5 h-5 text-blue-400" />} />
            <StatCard label="Sessões ativas (7d)"  value={sessionsActive7d}                       color="text-ohmega-green" bg="bg-ohmega-green/10 border-ohmega-green/20" icon={<Clock className="w-5 h-5 text-ohmega-green" />} />
          </div>

          {/* Mensagens */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Msgs dos usuários"  value={msgCounts.user.toLocaleString('pt-BR')}      color="text-white"      bg="bg-gray-800/40 border-gray-700"     icon={<Users className="w-5 h-5 text-gray-400" />} />
            <StatCard label="Respostas da IA"    value={msgCounts.assistant.toLocaleString('pt-BR')} color="text-ohmega-green" bg="bg-ohmega-green/10 border-ohmega-green/20" icon={<Cpu className="w-5 h-5 text-ohmega-green" />} />
            <StatCard label="Média tokens/sessão" value={avgTokensPerSession.toLocaleString('pt-BR')} color="text-purple-400" bg="bg-purple-500/10 border-purple-500/20" icon={<BarChart3 className="w-5 h-5 text-purple-400" />} />
            <StatCard label="Hora de pico"        value={peakHour ? `${peakHour[0]}h` : '—'}          sub={peakHour ? `${peakHour[1]} chamadas` : ''} color="text-amber-400" bg="bg-amber-500/10 border-amber-500/20" icon={<Clock className="w-5 h-5 text-amber-400" />} />
          </div>

          {/* Top usuários */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <Users className="w-4 h-4 text-ohmega-green" />Top Usuários por Tokens
              </h3>
              {topUsers.length === 0 && <p className="text-gray-600 text-sm">Sem dados ainda.</p>}
              <div className="space-y-3">
                {topUsers.map(([name, tokens], i) => (
                  <div key={name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-white flex items-center gap-2">
                        <span className="text-xs text-gray-600 w-4">#{i + 1}</span>
                        {name}
                      </span>
                      <span className="text-xs text-gray-500">{tokens.toLocaleString('pt-BR')}</span>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-ohmega-green rounded-full transition-all"
                        style={{ width: `${(tokens / maxUserTokens) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />Uso por Hora do Dia
              </h3>
              {Object.keys(byHour).length === 0 && <p className="text-gray-600 text-sm">Sem dados ainda.</p>}
              <div className="flex items-end gap-1 h-24">
                {Array.from({ length: 24 }, (_, h) => {
                  const count = byHour[h] ?? 0;
                  const height = maxHourCount > 0 ? (count / maxHourCount) * 100 : 0;
                  return (
                    <div key={h} className="flex-1 flex flex-col items-center gap-1">
                      <div className="w-full rounded-t-sm bg-ohmega-green/80 transition-all" title={`${h}h: ${count}`}
                        style={{ height: `${height}%`, minHeight: count > 0 ? '4px' : '0' }} />
                      {h % 6 === 0 && <span className="text-[8px] text-gray-700">{h}h</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Contextos & Projetos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6">
              <h3 className="font-bold text-white mb-4">Tipos de Contexto</h3>
              {Object.keys(byContext).length === 0 && <p className="text-gray-600 text-sm">Sem dados ainda.</p>}
              <div className="space-y-2">
                {Object.entries(byContext).sort((a, b) => b[1] - a[1]).map(([ctx, count]) => (
                  <div key={ctx} className="flex items-center justify-between">
                    <span className="text-sm text-gray-400 font-mono">{ctx}</span>
                    <span className="text-xs font-bold text-ohmega-green bg-ohmega-green/10 border border-ohmega-green/20 px-2 py-0.5 rounded-full">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6">
              <h3 className="font-bold text-white mb-4">Projetos com mais IA</h3>
              {topProjects.length === 0 && <p className="text-gray-600 text-sm">Sem dados de projetos ainda.</p>}
              <div className="space-y-2">
                {topProjects.map(([id, count], i) => (
                  <div key={id} className="flex items-center justify-between">
                    <span className="text-sm text-gray-400 font-mono truncate max-w-[200px]">#{i + 1} {id.slice(0, 8)}…</span>
                    <span className="text-xs font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full">{count} usos</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

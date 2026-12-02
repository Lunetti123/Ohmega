import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import { BarChart3, Search, Menu, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ACTION_ICONS: Record<string, string> = {
  'Criou evento': '📅', 'Apagou evento': '🗑️', 'Alterou status': '🔄',
  'Marcou como concluído': '✅', 'Desmarcou conclusão': '↩️',
  'Atualizou perfil': '👤', 'Fez upload de avatar': '📸', 'Fez login': '🔐',
  'Criou comunicado': '📢', 'Apagou comunicado': '🗑️',
  'Adicionou item': '📦', 'Editou item': '✏️', 'Removeu item': '🗑️',
  'Alterou role': '🛡️', 'Editou evento': '✏️',
  'Usou IA': '🤖', 'Criou projeto': '🚀', 'Apagou projeto': '🗑️',
  'Criou equipe': '👥', 'Adicionou membro ao projeto': '➕',
};

function getActionBorderColor(action: string): string {
  if (!action) return 'border-l-gray-700';
  if (action.includes('IA') || action.includes('Usou')) return 'border-l-[#00FFA3]';
  if (['Criou projeto','Apagou projeto','Adicionou membro ao projeto','Criou tarefa'].some(a => action.includes(a) || action === a)) return 'border-l-blue-500';
  if (['Criou equipe','Alterou role','Atualizou perfil','Fez upload de avatar'].includes(action)) return 'border-l-purple-500';
  if (['Criou comunicado','Apagou comunicado'].includes(action)) return 'border-l-yellow-500';
  if (['Adicionou item','Editou item','Removeu item'].includes(action)) return 'border-l-orange-500';
  return 'border-l-gray-700';
}

function Auditoria() {
  const nav = useNavigate();
  useDocumentTitle('Auditoria');
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [sidebar, setSidebar] = useState(() => window.innerWidth >= 768);
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 50;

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
      setProfile(authResult.profile);
      const { data: auditData } = await supabase.from('audit_log').select('*').order('created_at', { ascending: false }).range(0, 49);
      if (active && auditData) {
        setLogs(auditData);
        setHasMore(auditData.length === 50);
      }
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [nav, retryTick]);

  const loadMore = async () => {
    setLoadingMore(true);
    const nextPage = page + 1;
    const from = nextPage * PAGE_SIZE;
    const { data } = await supabase.from('audit_log').select('*').order('created_at', { ascending: false }).range(from, from + PAGE_SIZE - 1);
    if (data) {
      setLogs(prev => [...prev, ...data]);
      setHasMore(data.length === PAGE_SIZE);
      setPage(nextPage);
    }
    setLoadingMore(false);
  };

  const uniqueActions = [...new Set(logs.map(l => l.action))];

  const filtered = logs.filter(l => {
    if (filterAction !== 'all' && l.action !== filterAction) return false;
    if (search && !l.user_name?.toLowerCase().includes(search.toLowerCase()) && !l.action?.toLowerCase().includes(search.toLowerCase()) && !l.details?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const groupByDate = (items: any[]) => {
    const groups: Record<string, any[]> = {};
    items.forEach(item => {
      const date = new Date(item.created_at).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if (!groups[date]) groups[date] = [];
      groups[date].push(item);
    });
    return groups;
  };

  const grouped = groupByDate(filtered);

  function exportPDF() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Auditoria do Sistema — Ohmega', 14, 16);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`Exportado em ${new Date().toLocaleString('pt-BR')} · ${filtered.length} registros`, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [['Data/Hora', 'Usuário', 'Ação', 'Detalhes']],
      body: filtered.map(l => [
        new Date(l.created_at).toLocaleString('pt-BR'),
        l.user_name ?? '—',
        l.action ?? '—',
        l.details ?? '—',
      ]),
      headStyles: { fillColor: [0, 90, 59], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      styles: { fontSize: 8, cellPadding: 3 },
      columnStyles: { 3: { cellWidth: 70 } },
    });
    doc.save(`auditoria-ohmega-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  if (loading) return <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4"><div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" /><p className="font-semibold tracking-widest text-sm uppercase">Lendo o osciloscópio...</p></div>;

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

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="auditoria" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="p-4 md:p-8 max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-6 md:mb-8 animate-fade-in-up flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
                    <BarChart3 className="w-4 h-4 md:w-5 md:h-5 text-purple-400" />
                  </div>
                  Auditoria do Sistema
                </h1>
                <p className="text-gray-400 mt-1 text-sm">Histórico completo de ações. Quem fez o quê e quando.</p>
              </div>
            </div>
            <button
              onClick={exportPDF}
              className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 border border-purple-500/20 text-purple-400 hover:bg-purple-500/20 rounded-xl text-sm font-medium transition-colors"
              aria-label="Exportar auditoria em PDF"
            >
              <Download className="w-4 h-4" />
              Exportar PDF
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 animate-fade-in-up">
            {[
              { label: 'Total de ações',    value: logs.length,                                                      color: 'text-ohmega-green', bg: 'bg-ohmega-green/10 border-ohmega-green/20' },
              { label: 'Usuários ativos',   value: new Set(logs.map(l => l.user_name)).size,                         color: 'text-blue-400',     bg: 'bg-blue-500/10 border-blue-500/20' },
              { label: 'Ações hoje',        value: logs.filter(l => new Date(l.created_at).toDateString() === new Date().toDateString()).length, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
            ].map((s, i) => (
              <div key={s.label} className={`border rounded-2xl p-5 text-center hover:scale-[1.02] transition-all animate-fade-in-up ${s.bg}`}
                style={{ animationDelay: `${i * 0.08}s` }}>
                <p className={`text-3xl font-extrabold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filtros */}
          <div className="flex gap-4 mb-6 flex-wrap animate-fade-in-up">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por usuário, ação ou detalhe..."
                className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition" />
            </div>
            <select value={filterAction} onChange={e => setFilterAction(e.target.value)}
              className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer">
              <option value="all">Todas as ações</option>
              {uniqueActions.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          {/* Timeline */}
          {Object.entries(grouped).map(([date, items]) => (
            <div key={date} className="mb-8">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 capitalize flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-ohmega-green" />
                {date}
                <div className="flex-1 h-px bg-gray-800" />
                <span className="text-gray-700">{items.length} ação{items.length !== 1 ? 'ões' : ''}</span>
              </h3>
              <div className="space-y-2">
                {items.map((log: any, idx: number) => (
                  <div key={log.id}
                    className={`flex items-start gap-4 bg-[#161616] border border-gray-800 border-l-4 ${getActionBorderColor(log.action)} rounded-xl p-4 hover:border-gray-700 transition-all group animate-fade-in-up`}
                    style={{ animationDelay: `${Math.min(idx, 8) * 0.04}s` }}>
                    <div className="w-10 h-10 rounded-full bg-[#121212] flex items-center justify-center text-lg flex-shrink-0 border border-gray-800 group-hover:border-gray-700 transition">
                      {ACTION_ICONS[log.action] || '📝'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm">{log.user_name}</span>
                        <span className="text-gray-500 text-sm">{log.action}</span>
                      </div>
                      {log.details && <p className="text-gray-400 text-xs mt-1 leading-relaxed">{log.details}</p>}
                      {log.entity_type && (
                        <span className="text-[10px] text-gray-600 bg-gray-800/80 px-2 py-0.5 rounded-full mt-1.5 inline-block border border-gray-700/50">
                          {log.entity_type}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-600 flex-shrink-0 whitespace-nowrap font-mono">
                      {new Date(log.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-16">
              <BarChart3 className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500 text-lg font-bold">Nenhuma ação registrada ainda</p>
              <p className="text-gray-600 text-sm">As ações aparecerão aqui conforme a equipe usar o sistema.</p>
            </div>
          )}

          {/* Carregar mais */}
          {hasMore && filtered.length > 0 && !search && filterAction === 'all' && (
            <div className="text-center py-6">
              <button onClick={loadMore} disabled={loadingMore}
                className="px-6 py-2.5 rounded-xl border border-gray-700 text-gray-400 text-sm font-bold hover:bg-gray-800 hover:text-white transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 mx-auto">
                {loadingMore ? (
                  <><div className="w-4 h-4 border-2 border-gray-500 border-t-ohmega-green rounded-full animate-spin" />Carregando...</>
                ) : (
                  <>Carregar mais ações</>
                )}
              </button>
              <p className="text-xs text-gray-700 mt-2">{logs.length} ações carregadas</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Auditoria;

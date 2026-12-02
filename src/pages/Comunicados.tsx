import { useEffect, useState, useCallback, useRef } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { comunicadoSchema, getFirstZodError } from '../lib/schemas';
import { useKeyPress } from '../hooks/useKeyPress';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import { logAudit } from '../lib/audit';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import { useAI } from '../lib/AIContext';
import {
  Plus, X, Megaphone, AlertTriangle, Info, Pin, Trash2,
  Clock, Search, Sparkles, Circle, CheckCircle2, Bell, Menu,
} from 'lucide-react';
import { sendComunicadoEmail, isEmailConfigured } from '../lib/email';

const TYPES = [
  { key: 'info',    label: 'Informativo', icon: Info,          color: '#3B82F6', bg: 'bg-blue-500/10',   border: 'border-blue-500/25',   text: 'text-blue-400' },
  { key: 'aviso',   label: 'Aviso',       icon: AlertTriangle, color: '#F59E0B', bg: 'bg-yellow-500/10', border: 'border-yellow-500/25', text: 'text-yellow-400' },
  { key: 'urgente', label: 'Urgente',     icon: AlertTriangle, color: '#EF4444', bg: 'bg-red-500/10',    border: 'border-red-500/25',    text: 'text-red-400' },
];

function timeAgo(str: string) {
  const diff = (Date.now() - new Date(str).getTime()) / 1000;
  if (diff < 60)     return 'agora mesmo';
  if (diff < 3600)   return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400)  return `há ${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `há ${Math.floor(diff / 86400)} dia${Math.floor(diff / 86400) > 1 ? 's' : ''}`;
  return new Date(str).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getReadIds(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem('comunicados_read') ?? '[]')); }
  catch { return new Set(); }
}

function markRead(id: string) {
  const set = getReadIds();
  set.add(id);
  localStorage.setItem('comunicados_read', JSON.stringify([...set]));
}

function markAllRead(ids: string[]) {
  const set = getReadIds();
  ids.forEach(id => set.add(id));
  localStorage.setItem('comunicados_read', JSON.stringify([...set]));
}

export default function Comunicados() {
  const nav = useNavigate();
  useDocumentTitle('Comunicados');
  const { toasts, addToast, removeToast } = useToast();
  const { openPanel, pendingFormFill, clearFormFill } = useAI();

  const [profile, setProfile]       = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [authError, setAuthError]   = useState<string | null>(null);
  const [sidebar, setSidebar]       = useState(() => window.innerWidth >= 768);
  const [items, setItems]           = useState<any[]>([]);
  const [showModal, setShowModal]   = useState(false);
  const [saving, setSaving]         = useState(false);
  useKeyPress('Escape', () => setShowModal(false), showModal);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch]         = useState('');
  const [readIds, setReadIds]       = useState<Set<string>>(getReadIds);
  const [showOnlyUnread, setShowOnlyUnread] = useState(false);
  const [hasMore, setHasMore]               = useState(false);
  const [loadingMore, setLoadingMore]       = useState(false);

  const FORM_INITIAL = { title: '', body: '', type: 'info', is_pinned: false };
  const [form, setForm, clearFormDraft] = usePersistentState('comunicado_rascunho', FORM_INITIAL);
  const markAllTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Form-fill via IA
  useEffect(() => {
    if (pendingFormFill?.formId === 'new_comunicado' && showModal) {
      setForm(prev => ({ ...prev, ...pendingFormFill.fields }));
      clearFormFill();
      addToast('Campos preenchidos pela IA! ⚡');
    }
  }, [pendingFormFill, showModal, clearFormFill, addToast]);

  const fetchAll = useCallback(async () => {
    const authResult = await authenticateSession({ blockPublic: true });
    if (authResult.status !== 'ok') {
      const errMsg = await handleFailedAuthSession(authResult, nav);
      if (errMsg) setAuthError(errMsg);
      setLoading(false);
      return;
    }
    setAuthError(null);
    setProfile(authResult.profile);

    const { data, error: err } = await supabase
      .from('comunicados')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50);

    if (err) {
      console.warn('Tabela comunicados não encontrada.');
      setItems([]);
      setHasMore(false);
    } else {
      setItems(data ?? []);
      setHasMore((data?.length ?? 0) === 50);
    }
    setLoading(false);
  }, [nav]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    const { data } = await supabase
      .from('comunicados')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(items.length, items.length + 49);
    if (data) {
      setItems(prev => [...prev, ...data.filter(d => !prev.some(p => p.id === d.id))]);
      setHasMore(data.length === 50);
    }
    setLoadingMore(false);
  }, [items.length]);

  // Realtime: novos comunicados aparecem ao vivo
  useEffect(() => {
    const channel = supabase
      .channel('comunicados-page')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'comunicados' }, payload => {
        setItems(prev => {
          const exists = prev.some(i => i.id === payload.new.id);
          if (exists) return prev;
          const newItem = payload.new as any;
          // Pinned ficam no topo
          if (newItem.is_pinned) return [newItem, ...prev];
          const pinned = prev.filter(i => i.is_pinned);
          const rest   = prev.filter(i => !i.is_pinned);
          return [...pinned, newItem, ...rest];
        });
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'comunicados' }, payload => {
        setItems(prev => prev.filter(i => i.id !== (payload.old as any).id));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'comunicados' }, () => {
        fetchAll();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchAll]);

  // Marcar como lido após 2s na página
  useEffect(() => {
    if (items.length === 0) return;
    if (markAllTimerRef.current) clearTimeout(markAllTimerRef.current);
    markAllTimerRef.current = setTimeout(() => {
      const ids = items.map(i => i.id);
      markAllRead(ids);
      setReadIds(getReadIds());
      localStorage.setItem('comunicados_last_seen', new Date().toISOString());
    }, 2000);
    return () => { if (markAllTimerRef.current) clearTimeout(markAllTimerRef.current); };
  }, [items]);

  const canManage = ['admin', 'developer', 'professora', 'secretario'].includes(profile?.role);
  const canCreate = profile?.role !== 'public';

  const handleCreate = async () => {
    const validationError = getFirstZodError(comunicadoSchema, form);
    if (validationError) { addToast(validationError); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('comunicados').insert({
        title: form.title,
        body: form.body || null,
        type: form.type,
        is_pinned: form.is_pinned && canManage,
        created_by: profile.id,
        created_by_name: profile.name,
      });
      if (error) throw error;
      await logAudit('Criou comunicado', 'Título: ' + form.title, 'announcement');

      // Enviar email para membros com notif_email ativado
      if (isEmailConfigured()) {
        const { data: notifUsers } = await supabase
          .from('users')
          .select('id, name, email')
          .eq('notif_email', true)
          .neq('id', profile.id);

        if (notifUsers) {
          for (const u of notifUsers) {
            if (u.email) {
              sendComunicadoEmail(u.email, u.name || 'Membro', form.title, form.body, profile.name);
            }
          }
        }
      }

      setShowModal(false);
      clearFormDraft();
      addToast('Sinal transmitido! 📢');
    } catch (e: any) {
      addToast('🔥 Fusível queimado! ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    await supabase.from('comunicados').delete().eq('id', confirmDel);
    await logAudit('Apagou comunicado', 'ID: ' + confirmDel, 'announcement', confirmDel);
    setConfirmDel(null);
    addToast('Comunicado removido.', 'warning');
  };

  const togglePin = async (item: any) => {
    await supabase.from('comunicados').update({ is_pinned: !item.is_pinned }).eq('id', item.id);
    addToast(item.is_pinned ? 'Comunicado desafixado.' : 'Comunicado fixado no topo! 📌');
    fetchAll();
  };

  const handleMarkRead = (id: string) => {
    markRead(id);
    setReadIds(getReadIds());
  };

  const filtered = items
    .filter(i => filterType === 'all' || i.type === filterType)
    .filter(i => !search || i.title?.toLowerCase().includes(search.toLowerCase()) || i.body?.toLowerCase().includes(search.toLowerCase()) || i.created_by_name?.toLowerCase().includes(search.toLowerCase()))
    .filter(i => !showOnlyUnread || !readIds.has(i.id));

  const unreadCount = items.filter(i => !readIds.has(i.id)).length;

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Sintonizando o canal...</p>
    </div>
  );

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setLoading(true);
        setAuthError(null);
        fetchAll();
      }}
      onBackToLogin={async () => {
        await signOutClean();
        nav('/login?reason=network_error');
      }}
    />
  );

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="comunicados" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-4xl mx-auto p-4 md:p-8">

          {/* Header */}
          <div className="flex justify-between items-start md:items-end mb-6 md:mb-8 animate-fade-in-up flex-wrap gap-4">
            <div className="flex items-start gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition mt-0.5">
                <Menu className="w-5 h-5" />
              </button>
              <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3 flex-wrap">
                <div className="w-10 h-10 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center">
                  <Megaphone className="w-5 h-5 text-ohmega-green" />
                </div>
                Comunicados
                {unreadCount > 0 && (
                  <span className="text-sm font-bold bg-red-500 text-white px-2.5 py-0.5 rounded-full animate-pulse">
                    {unreadCount} novo{unreadCount > 1 ? 's' : ''}
                  </span>
                )}
              </h1>
              <p className="text-gray-400 mt-1 text-sm">Avisos, informes e urgências da equipe. Fique por dentro! 📣</p>
              </div>
            </div>
            {canCreate && (
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] hover:scale-105 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />Novo Comunicado
              </button>
            )}
          </div>

          {/* Barra de busca e filtros */}
          <div className="space-y-3 mb-6 animate-fade-in-up">
            {/* Busca */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar comunicados por título, conteúdo ou autor..."
                className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-ohmega-green outline-none transition"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filtros */}
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setFilterType('all')}
                className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${filterType === 'all' ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}>
                Todos ({items.length})
              </button>
              {TYPES.map(t => (
                <button key={t.key} onClick={() => setFilterType(t.key)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${filterType === t.key ? `${t.text} ${t.bg} ${t.border}` : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}>
                  {t.label} ({items.filter(i => i.type === t.key).length})
                </button>
              ))}
              {unreadCount > 0 && (
                <button onClick={() => setShowOnlyUnread(p => !p)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${showOnlyUnread ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}>
                  <Bell className="w-3.5 h-3.5" />Não lidos ({unreadCount})
                </button>
              )}
            </div>
          </div>

          {/* Lista vazia */}
          {filtered.length === 0 && (
            <div className="text-center py-20 animate-fade-in-up">
              <Megaphone className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500 text-lg font-bold">
                {search ? 'Nenhum resultado encontrado' : showOnlyUnread ? 'Você leu todos os comunicados!' : 'Nenhum comunicado ainda'}
              </p>
              <p className="text-gray-600 text-sm mt-1">
                {search ? `Sem resultados para "${search}"` : canCreate ? 'Clique em "Novo Comunicado" para publicar algo.' : 'Os admins ainda não publicaram nada. Calma lá!'}
              </p>
            </div>
          )}

          <div className="space-y-4" id="comunicados-list">
            {filtered.map((item, idx) => {
              const cfg = TYPES.find(t => t.key === item.type) ?? TYPES[0];
              const Icon = cfg.icon;
              const canDel = canManage || item.created_by === profile?.id;
              const isUnread = !readIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className={`${cfg.bg} border ${cfg.border} rounded-2xl p-5 shadow-xl relative animate-fade-in-up transition-all ${item.is_pinned ? 'ring-1 ring-ohmega-green/20' : ''} ${isUnread ? 'ring-1 ring-white/10' : 'opacity-90'}`}
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  {/* Badge novo */}
                  {isUnread && (
                    <div className="absolute top-3 left-3 w-2 h-2 bg-ohmega-green rounded-full animate-pulse" title="Novo" />
                  )}

                  {item.is_pinned && (
                    <div className="absolute top-3 right-12 flex items-center gap-1 text-ohmega-green text-[10px] font-bold bg-ohmega-green/10 px-2 py-0.5 rounded-full border border-ohmega-green/20">
                      <Pin className="w-3 h-3" />Fixado
                    </div>
                  )}

                  <div className="flex items-start gap-4">
                    <div className={`p-2.5 rounded-xl ${cfg.bg} border ${cfg.border} flex-shrink-0`}>
                      <Icon className={`w-5 h-5 ${cfg.text}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-3 flex-wrap mb-1">
                        <h3 className="text-lg font-extrabold text-white leading-tight">{item.title}</h3>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${cfg.bg} border ${cfg.border} ${cfg.text} uppercase tracking-wider flex-shrink-0`}>
                          {cfg.label}
                        </span>
                        {isUnread && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 flex-shrink-0">
                            Novo
                          </span>
                        )}
                      </div>
                      {item.body && <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line mt-2">{item.body}</p>}
                      <div className="flex items-center gap-3 mt-3 text-xs text-gray-500 flex-wrap">
                        <span className="font-semibold text-gray-400">{item.created_by_name}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{timeAgo(item.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 flex-shrink-0 flex-col items-center">
                      {/* Marcar como lido/não lido */}
                      <button
                        onClick={() => handleMarkRead(item.id)}
                        title={isUnread ? 'Marcar como lido' : 'Já lido'}
                        className={`p-2 rounded-xl border transition-all active:scale-90 ${isUnread ? 'text-ohmega-green border-ohmega-green/30 bg-ohmega-green/10 hover:bg-ohmega-green/20' : 'text-gray-700 border-gray-800 opacity-50'}`}
                      >
                        {isUnread ? <Circle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                      </button>
                      {canManage && (
                        <button
                          onClick={() => togglePin(item)}
                          title={item.is_pinned ? 'Desafixar' : 'Fixar no topo'}
                          className={`p-2 rounded-xl border transition-all active:scale-90 ${item.is_pinned ? 'text-ohmega-green border-ohmega-green/30 bg-ohmega-green/10' : 'text-gray-500 border-gray-700 hover:text-ohmega-green hover:border-ohmega-green/30 hover:bg-ohmega-green/5'}`}
                        >
                          <Pin className="w-4 h-4" />
                        </button>
                      )}
                      {canDel && (
                        <button
                          onClick={() => setConfirmDel(item.id)}
                          className="p-2 rounded-xl border border-gray-700 text-gray-500 hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/5 transition-all active:scale-90"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Carregar mais */}
          {hasMore && (
            <div className="flex justify-center py-4">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="px-6 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 hover:bg-gray-800 transition text-sm font-medium disabled:opacity-50"
              >
                {loadingMore ? 'Carregando...' : 'Carregar mais'}
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Modal Criar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)} role="dialog" aria-modal="true" aria-labelledby="comunicado-modal-title">
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 id="comunicado-modal-title" className="text-xl font-bold flex items-center gap-2"><Megaphone className="w-5 h-5 text-ohmega-green" />Novo Comunicado</h2>
              <button onClick={() => setShowModal(false)} aria-label="Fechar" className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" aria-hidden="true" /></button>
            </div>
            <div className="p-6 space-y-4">
              <input
                type="text"
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="Título do comunicado *"
                autoFocus
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition"
              />

              {/* Tipo */}
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Tipo</label>
                <div className="flex gap-3">
                  {TYPES.map(t => (
                    <button key={t.key} type="button" onClick={() => setForm({ ...form, type: t.key })}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.type === t.key ? `${t.text} ${t.bg} ${t.border}` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={form.body}
                onChange={e => setForm({ ...form, body: e.target.value })}
                placeholder="Corpo do comunicado (opcional — pode usar quebras de linha)"
                rows={4}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none"
              />

              {canManage && (
                <label className="flex items-center gap-3 cursor-pointer hover:text-white transition text-gray-300 text-sm">
                  <input type="checkbox" checked={form.is_pinned} onChange={e => setForm({ ...form, is_pinned: e.target.checked })} className="accent-ohmega-green w-4 h-4" />
                  <Pin className="w-4 h-4 text-ohmega-green" />Fixar no topo da lista
                </label>
              )}

              {/* IA */}
              <button type="button"
                onClick={() => openPanel('general', undefined, { formId: 'new_comunicado' })}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-ohmega-green hover:text-emerald-300 border border-ohmega-green/20 rounded-xl hover:bg-ohmega-green/5 transition">
                <Sparkles className="w-3.5 h-3.5" />Ω Ajuda da IA para redigir
              </button>

              <button
                onClick={handleCreate}
                disabled={saving || !form.title}
                className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                {saving ? 'Publicando...' : 'Publicar Comunicado 📢'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!confirmDel}
        title="Remover Comunicado"
        message="Tem certeza? O comunicado será removido permanentemente."
        confirmLabel="Remover"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}

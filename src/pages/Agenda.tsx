import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersistentState } from '../hooks/usePersistentState';
import { eventoSchema, getFirstZodError } from '../lib/schemas';
import { useKeyPress } from '../hooks/useKeyPress';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import { logAudit } from '../lib/audit';
import { canEditAnyEvent } from '../lib/permissions';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import {
  Plus, ChevronLeft, ChevronRight, X, Clock, User as UserIcon,
  Trash2, MapPin, Repeat, Eye, Search, Check, CheckCheck,
  AlertTriangle, Filter, Edit2, List, Calendar as CalendarIcon, Menu,
  Users as UsersIcon, FolderKanban, ExternalLink,
} from 'lucide-react';

const CATS = [
  { key:'reuniao',         label:'Reunião',          emoji:'📋', color:'#3B82F6' },
  { key:'coffee',          label:'Coffee Break',     emoji:'☕', color:'#F59E0B' },
  { key:'prazo',           label:'Prazo/Entrega',    emoji:'🔴', color:'#EF4444' },
  { key:'lab',             label:'Laboratório',      emoji:'🔬', color:'#8B5CF6' },
  { key:'atividade',       label:'Atividade',        emoji:'⚡', color:'#10B981' },
  { key:'apresentacao',    label:'Apresentação',     emoji:'🎤', color:'#EC4899' },
  { key:'entrega_projeto', label:'Entrega Projeto',  emoji:'📦', color:'#F97316' },
  { key:'entrega_item',    label:'Entrega Item',     emoji:'📬', color:'#14B8A6' },
  { key:'oficina',         label:'Oficina',          emoji:'🔧', color:'#6366F1' },
  { key:'competicao',      label:'Competição',       emoji:'🏆', color:'#EAB308' },
  { key:'social',          label:'Social',           emoji:'🎉', color:'#F43F5E' },
  { key:'prova',           label:'Prova',            emoji:'📝', color:'#DC2626' },
  { key:'visita',          label:'Visita Técnica',   emoji:'🏭', color:'#0EA5E9' },
  { key:'treinamento',     label:'Treinamento',      emoji:'🎓', color:'#7C3AED' },
  { key:'manutencao',      label:'Manutenção',       emoji:'🛠️', color:'#78716C' },
  { key:'geral',           label:'Geral',            emoji:'📌', color:'#6B7280' },
];

const EMOJIS = ['📋','☕','🔴','🔬','⚡','🎤','📦','📬','🔧','🏆','🎉','📝','🏭','🎓','🛠️','📌','🚀','💡','🔥','❤️','⭐','🎯','🧪','💻','📊','🗓️','🕐','📍','🎨','🧠','🤝','🏅','🔋','⚙️','📐','🧲','💰','📎','🔔','✅','❌','⚠️','🎵','🍕','🏀','🎮','🌟','💪'];
const COLORS = ['#3B82F6','#EF4444','#10B981','#F59E0B','#8B5CF6','#EC4899','#F97316','#14B8A6','#6366F1','#EAB308','#F43F5E','#DC2626','#0EA5E9','#7C3AED','#78716C','#6B7280','#22D3EE','#A3E635','#FB923C','#E879F9','#34D399','#38BDF8','#FACC15','#FB7185'];
const RECUR = [{key:'none',label:'Não repete'},{key:'daily',label:'Diário'},{key:'weekly',label:'Semanal'},{key:'biweekly',label:'Quinzenal'},{key:'monthly',label:'Mensal'}];
const PRIORITIES = [{key:'alta',label:'🔴 Alta',c:'text-red-400'},{key:'media',label:'🟡 Média',c:'text-yellow-400'},{key:'baixa',label:'🟢 Baixa',c:'text-green-400'}];
const STATUSES = [{key:'pendente',label:'Pendente',c:'text-yellow-500'},{key:'em_andamento',label:'Em Andamento',c:'text-blue-400'},{key:'concluido',label:'Concluído',c:'text-green-400'},{key:'cancelado',label:'Cancelado',c:'text-red-500'}];

const EMPTY_FORM = {
  title:'', description:'', event_date:'', start_time:'', end_time:'', event_type:'geral',
  custom_emoji:'', custom_color:'#3B82F6', recurrence_type:'none', recurrence_end_date:'',
  location:'', priority:'media', status:'pendente', selectedMembers:[] as string[],
  notify_1w:false, notify_1d:false,
};

function getStyle(ev: any) {
  const c = CATS.find(x => x.key === ev.event_type) ?? CATS[15];
  return { color: ev.custom_color || c.color, emoji: ev.custom_emoji || c.emoji };
}

const fmtTime = (t: string | null) => t ? t.substring(0, 5) : '';

const moNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

export default function Agenda() {
  const nav = useNavigate();
  useDocumentTitle('Agenda Oficial');
  const { toasts, addToast, removeToast } = useToast();

  const [profile, setProfile]       = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [authError, setAuthError]   = useState<string | null>(null);
  const [sidebar, setSidebar]       = useState(() => window.innerWidth >= 768);
  const [rawEvents, setRawEvents]   = useState<any[]>([]);
  const [allMembers, setAllMembers] = useState<any[]>([]);
  const [eventMembers, setEventMembers] = useState<Record<string, any[]>>({});
  const [projects, setProjects]     = useState<any[]>([]);
  const [showProjects, setShowProjects] = useState(true);
  const [curDate, setCurDate]       = useState(new Date());
  const [selDate, setSelDate]       = useState<string | null>(null);
  const [viewMode, setViewMode]     = useState<'calendar' | 'list'>('calendar');

  // Modal criar
  const [showModal, setShowModal]   = useState(false);
  useKeyPress('Escape', () => setShowModal(false), showModal);
  const [showEmoji, setShowEmoji]   = useState(false);
  const [showColor, setShowColor]   = useState(false);
  const [saving, setSaving]         = useState(false);
  const [nf, setNf, clearNfDraft]   = usePersistentState('agenda_evento_rascunho', { ...EMPTY_FORM });
  const [memberSearch, setMemberSearch] = useState('');

  // Modal visualizar
  const [viewEv, setViewEv]         = useState<any>(null);

  // Modal editar
  const [editEv, setEditEv]         = useState<any>(null);
  const [editForm, setEditForm]     = useState({ ...EMPTY_FORM });
  const [showEditEmoji, setShowEditEmoji] = useState(false);
  const [showEditColor, setShowEditColor] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  // Confirm delete
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // Filtros
  const [filterType, setFilterType]       = useState('all');
  const [filterStatus, setFilterStatus]   = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters]     = useState(false);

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

    const [evRes, memRes, emRes, projRes] = await Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: true }).limit(300),
      supabase.from('users').select('id,name,email,role,avatar_url'),
      supabase.from('event_members').select('*'),
      supabase.from('projects').select('id,title,status,type,start_date,end_date,cover_color,priority').not('end_date', 'is', null),
    ]);

    if (evRes.data) setRawEvents(evRes.data);
    if (memRes.data) setAllMembers(memRes.data);
    if (emRes.data) {
      const map: Record<string, any[]> = {};
      emRes.data.forEach((m: any) => { if (!map[m.event_id]) map[m.event_id] = []; map[m.event_id].push(m); });
      setEventMembers(map);
    }
    if (projRes.data) setProjects(projRes.data);
    setLoading(false);
  }, [nav]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Expand recurring ──────────────────────────────────────
  const expandEvents = () => {
    const exp: any[] = [];
    const mx = new Date(curDate.getFullYear(), curDate.getMonth() + 2, 0);
    const mn = new Date(curDate.getFullYear(), curDate.getMonth() - 1, 1);
    for (const ev of rawEvents) {
      if (!ev.recurrence_type || ev.recurrence_type === 'none') { exp.push(ev); continue; }
      const s = new Date(ev.event_date + 'T00:00:00');
      const e = ev.recurrence_end_date ? new Date(ev.recurrence_end_date + 'T00:00:00') : mx;
      let c = new Date(s), n = 0;
      while (c <= e && c <= mx && n < 200) {
        if (c >= mn) {
          const ds = c.toISOString().split('T')[0];
          exp.push({ ...ev, event_date: ds, id: `${ev.id}_${ds}`, _isRecurrence: true, _baseId: ev.id });
        }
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

  // Criar eventos virtuais a partir de prazos e inícios de projetos
  const todayISO = new Date().toISOString().split('T')[0];
  const projectEvents: any[] = showProjects ? projects.flatMap(p => {
    const evs: any[] = [];
    const projDone = p.status === 'concluido';
    const projCancelled = p.status === 'cancelado';

    // Evento de entrega (prazo final) — só se o projeto TEM end_date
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

    // Evento de início — se o start_date já passou, marcar como concluído (o projeto já começou!)
    if (p.start_date && p.start_date !== p.end_date) {
      const startPassed = p.start_date < todayISO;
      evs.push({
        id: `proj_start_${p.id}`,
        title: `Início: ${p.title}`,
        event_date: p.start_date,
        event_type: 'atividade',
        custom_emoji: '🚀',
        custom_color: p.cover_color ?? '#10B981',
        priority: p.priority ?? 'media',
        // Se já passou a data de início, o projeto já começou → concluído
        // Se o projeto foi cancelado → cancelado
        // Se ainda não chegou → pendente
        status: projCancelled ? 'cancelado' : startPassed ? 'concluido' : 'pendente',
        _isProject: true,
        _projectId: p.id,
        created_by_name: 'Projeto',
        recurrence_type: 'none',
      });
    }
    return evs;
  }) : [];

  const events = [...expandEvents(), ...projectEvents];
  const yr = curDate.getFullYear(), mo = curDate.getMonth();
  const fd = new Date(yr, mo, 1).getDay(), dm = new Date(yr, mo + 1, 0).getDate();
  const today = new Date(), todayStr = today.toISOString().split('T')[0];
  const isToday  = (d: number) => d === today.getDate() && mo === today.getMonth() && yr === today.getFullYear();
  const isOverdue = (ev: any) => ev.event_date < todayStr && ev.status !== 'concluido' && ev.status !== 'cancelado';
  const getDayEvs = (d: number) => {
    const ds = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return events.filter(e => e.event_date === ds);
  };

  const uniqueUpcoming = [...rawEvents, ...projectEvents]
    .filter(e => e.event_date >= todayStr)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  const applyFilters = (evs: any[]) => evs.filter(e => {
    if (filterType !== 'all' && e.event_type !== filterType) return false;
    if (filterStatus !== 'all' && (e.status ?? 'pendente') !== filterStatus) return false;
    if (filterPriority !== 'all' && (e.priority ?? 'media') !== filterPriority) return false;
    return true;
  });

  const selEvs = selDate ? applyFilters(events.filter(e => e.event_date === selDate)) : [];
  const getMembers  = (evId: string) => { const base = evId.includes('_') ? evId.split('_')[0] : evId; return eventMembers[base] ?? []; };
  const getProgress = (evId: string) => {
    const m = getMembers(evId);
    if (!m.length) return null;
    const done = m.filter((x: any) => x.completed).length;
    return { done, total: m.length, pct: Math.round(done / m.length * 100) };
  };

  const toggleMember  = (uid: string) => setNf(p => ({ ...p, selectedMembers: p.selectedMembers.includes(uid) ? p.selectedMembers.filter(x => x !== uid) : [...p.selectedMembers, uid] }));
  const toggleAll     = () => setNf(p => ({ ...p, selectedMembers: p.selectedMembers.length === allMembers.length ? [] : allMembers.map(m => m.id) }));
  const filtMembers   = allMembers.filter(m => m.name?.toLowerCase().includes(memberSearch.toLowerCase()) || m.email?.toLowerCase().includes(memberSearch.toLowerCase()));

  // ── CRUD ──────────────────────────────────────────────────
  const handleCreate = async () => {
    const validationError = getFirstZodError(eventoSchema, nf);
    if (validationError) { addToast(validationError); return; }
    setSaving(true);
    try {
      const { data: ev, error } = await supabase.from('events').insert({
        title: nf.title, description: nf.description || null, event_date: nf.event_date,
        start_time: nf.start_time || null, end_time: nf.end_time || null, event_type: nf.event_type,
        custom_emoji: nf.custom_emoji || null, custom_color: nf.custom_color || null,
        recurrence_type: nf.recurrence_type, recurrence_end_date: nf.recurrence_end_date || null,
        location: nf.location || null, priority: nf.priority, status: nf.status,
        notify_1week: nf.notify_1w, notify_1day: nf.notify_1d,
        created_by: profile.id, created_by_name: profile.name,
      }).select().single();
      if (error) throw error;
      if (nf.selectedMembers.length > 0 && ev) {
        await supabase.from('event_members').insert(nf.selectedMembers.map(uid => ({ event_id: ev.id, user_id: uid })));
      }
      await logAudit('Criou evento', 'Evento: ' + nf.title, 'event', ev?.id);
      setShowModal(false);
      clearNfDraft();
      addToast('Evento energizado! 📅');
      fetchAll();
    } catch (e: any) {
      addToast('⚡ Curto-circuito! ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (evId: string) => {
    const real = evId.includes('_') ? evId.split('_')[0] : evId;
    setConfirmDelete(real);
  };

  const confirmDeleteAction = async () => {
    if (!confirmDelete) return;
    await supabase.from('events').delete().eq('id', confirmDelete);
    await logAudit('Apagou evento', 'ID: ' + confirmDelete, 'event', confirmDelete);
    setConfirmDelete(null);
    setViewEv(null);
    addToast('Descarregado com segurança. ⚡', 'warning');
    fetchAll();
  };

  const handleComplete = async (evId: string) => {
    const real = evId.includes('_') ? evId.split('_')[0] : evId;
    const existing = (eventMembers[real] ?? []).find((m: any) => m.user_id === profile.id);
    if (!existing) return;
    await supabase.from('event_members').update({
      completed: !existing.completed,
      completed_at: !existing.completed ? new Date().toISOString() : null,
      completed_by_name: profile.name,
    }).eq('id', existing.id);
    await logAudit(existing.completed ? 'Desmarcou conclusão' : 'Marcou como concluído', 'Evento ID: ' + real, 'event', real);
    addToast(existing.completed ? 'Marcação removida.' : 'Marcado como concluído! ✅');
    fetchAll();
    if (viewEv) setViewEv({ ...viewEv });
  };

  const handleStatusChange = async (evId: string, newStatus: string) => {
    const real = evId.includes('_') ? evId.split('_')[0] : evId;
    await supabase.from('events').update({ status: newStatus }).eq('id', real);
    await logAudit('Alterou status', 'Novo status: ' + newStatus, 'event', real);
    addToast('Status atualizado.');
    fetchAll();
    if (viewEv) setViewEv({ ...viewEv, status: newStatus });
  };

  const openEdit = (ev: any) => {
    const real = ev._isRecurrence
      ? rawEvents.find(r => r.id === ev._baseId) ?? ev
      : rawEvents.find(r => r.id === ev.id) ?? ev;
    const members = getMembers(real.id);
    setEditForm({
      title: real.title ?? '',
      description: real.description ?? '',
      event_date: real.event_date ?? '',
      start_time: real.start_time ?? '',
      end_time: real.end_time ?? '',
      event_type: real.event_type ?? 'geral',
      custom_emoji: real.custom_emoji ?? '',
      custom_color: real.custom_color ?? '#3B82F6',
      recurrence_type: real.recurrence_type ?? 'none',
      recurrence_end_date: real.recurrence_end_date ?? '',
      location: real.location ?? '',
      priority: real.priority ?? 'media',
      status: real.status ?? 'pendente',
      selectedMembers: members.map((m: any) => m.user_id),
      notify_1w: real.notify_1week ?? false,
      notify_1d: real.notify_1day ?? false,
    });
    setEditEv(real);
    setViewEv(null);
  };

  const handleEdit = async () => {
    if (!editEv || !editForm.title || !editForm.event_date) return;
    setEditSaving(true);
    try {
      const real = editEv.id;
      await supabase.from('events').update({
        title: editForm.title, description: editForm.description || null,
        event_date: editForm.event_date, start_time: editForm.start_time || null,
        end_time: editForm.end_time || null, event_type: editForm.event_type,
        custom_emoji: editForm.custom_emoji || null, custom_color: editForm.custom_color || null,
        recurrence_type: editForm.recurrence_type, recurrence_end_date: editForm.recurrence_end_date || null,
        location: editForm.location || null, priority: editForm.priority, status: editForm.status,
        notify_1week: editForm.notify_1w, notify_1day: editForm.notify_1d,
      }).eq('id', real);
      // atualizar membros
      await supabase.from('event_members').delete().eq('event_id', real);
      if (editForm.selectedMembers.length > 0) {
        await supabase.from('event_members').insert(editForm.selectedMembers.map(uid => ({ event_id: real, user_id: uid })));
      }
      await logAudit('Editou evento', 'Evento: ' + editForm.title, 'event', real);
      setEditEv(null);
      addToast('Circuito atualizado! ✏️');
      fetchAll();
    } catch (e: any) {
      addToast('🔌 Resistência encontrada! ' + e.message, 'error');
    } finally {
      setEditSaving(false);
    }
  };

  // ── Listagem agrupada por mês ─────────────────────────────
  const listEvents = applyFilters(showProjects ? [...rawEvents, ...projectEvents] : rawEvents)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  const listByMonth: Record<string, any[]> = {};
  listEvents.forEach(ev => {
    const [y, m] = ev.event_date.split('-');
    const key = `${moNames[parseInt(m) - 1]} ${y}`;
    if (!listByMonth[key]) listByMonth[key] = [];
    listByMonth[key].push(ev);
  });

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Carregando o circuito da agenda...</p>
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
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="agenda" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="p-4 md:p-8">
          {/* Header */}
          <div className="mb-6 flex justify-between items-start md:items-center flex-wrap gap-4 animate-fade-in-up">
            <div className="flex items-start gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition mt-0.5">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Agenda Oficial 📅</h1>
                <p className="text-gray-400 mt-1 text-sm">Organize reuniões, prazos e entregas. Na fé e na organização! ⚡</p>
              </div>
            </div>
            <div className="flex gap-2 md:gap-3 flex-wrap">
              {/* Toggle de visualização */}
              <div className="flex bg-[#161616] border border-gray-700 rounded-xl overflow-hidden">
                <button
                  onClick={() => setViewMode('calendar')}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold transition-all ${viewMode === 'calendar' ? 'bg-ohmega-green/10 text-ohmega-green' : 'text-gray-400 hover:text-white'}`}
                >
                  <CalendarIcon className="w-4 h-4" />Calendário
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold transition-all ${viewMode === 'list' ? 'bg-ohmega-green/10 text-ohmega-green' : 'text-gray-400 hover:text-white'}`}
                >
                  <List className="w-4 h-4" />Lista
                </button>
              </div>
              <button
                onClick={() => setShowProjects(p => !p)}
                title="Mostrar/ocultar prazos de projetos"
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold border transition-all active:scale-95 ${showProjects ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
              >
                <FolderKanban className="w-4 h-4" />Projetos {projects.length > 0 && `(${projects.length})`}
              </button>
              <button
                onClick={() => setShowFilters(p => !p)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold border transition-all active:scale-95 ${showFilters ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
              >
                <Filter className="w-4 h-4" />Filtros
              </button>
              <button
                onClick={() => { setShowModal(true); setNf({ ...EMPTY_FORM, event_date: selDate ?? todayStr }); }}
                className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] hover:scale-105 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />Novo Evento
              </button>
            </div>
          </div>

          {/* Filtros */}
          {showFilters && (
            <div className="mb-6 bg-[#161616] border border-gray-800 rounded-2xl p-4 flex gap-4 flex-wrap items-center animate-fade-in-up">
              <select value={filterType} onChange={e => setFilterType(e.target.value)} className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition">
                <option value="all">Todos os tipos</option>
                {CATS.map(c => <option key={c.key} value={c.key}>{c.emoji} {c.label}</option>)}
              </select>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition">
                <option value="all">Todos os status</option>
                {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition">
                <option value="all">Todas prioridades</option>
                {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
              <button onClick={() => { setFilterType('all'); setFilterStatus('all'); setFilterPriority('all'); }} className="text-xs text-gray-500 hover:text-white transition px-2 py-1 rounded">Limpar</button>
            </div>
          )}

          {/* ── MODO CALENDÁRIO ───────────────────────────── */}
          {viewMode === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6 animate-fade-in-up">
              {/* Calendário */}
              <div className="lg:col-span-3 bg-[#161616] border border-gray-800 rounded-2xl shadow-xl overflow-hidden">

                <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#1a1a1a]">
                  <h3 className="text-lg font-bold">{moNames[mo]} {yr}</h3>
                  <div className="flex gap-2">
                    <button onClick={() => setCurDate(new Date(yr, mo - 1, 1))} className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all hover:scale-105 active:scale-90">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button onClick={() => setCurDate(new Date())} className="px-3 py-1.5 bg-[#121212] border border-gray-700 rounded-lg text-xs font-bold hover:bg-gray-800 hover:text-ohmega-green transition">Hoje</button>
                    <button onClick={() => setCurDate(new Date(yr, mo + 1, 1))} className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all hover:scale-105 active:scale-90">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                <div className="min-w-[420px] grid grid-cols-7 bg-[#121212] border-b border-gray-800">
                  {['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d => (
                    <div key={d} className="py-3 text-center text-[10px] font-bold text-gray-600 uppercase tracking-wider border-r border-gray-800 last:border-0">{d}</div>
                  ))}
                </div>
                <div className="min-w-[420px] grid grid-cols-7 auto-rows-[80px] md:auto-rows-[110px]">
                  {Array.from({ length: fd }, (_, i) => <div key={`e${i}`} className="bg-[#0e0e0e] border-b border-r border-gray-800/30" />)}
                  {Array.from({ length: dm }, (_, i) => {
                    const d = i + 1;
                    const devs = applyFilters(getDayEvs(d));
                    const ds = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    const sel = selDate === ds;
                    return (
                      <div
                        key={d}
                        onClick={() => setSelDate(ds === selDate ? null : ds)}
                        className={[
                          'p-1.5 border-b border-r border-gray-800/50 hover:bg-[#1e1e1e] transition-colors cursor-pointer flex flex-col overflow-hidden',
                          isToday(d) ? 'bg-ohmega-green/5 ring-1 ring-inset ring-ohmega-green/30' : '',
                          sel ? 'bg-ohmega-green/10 ring-2 ring-inset ring-ohmega-green/50' : '',
                        ].join(' ')}
                      >
                        <div className="flex justify-between items-center mb-0.5">
                          <span className={`text-sm ${isToday(d) ? 'font-black text-ohmega-green' : 'text-gray-400 font-medium'}`}>{d}</span>
                          {devs.length > 0 && <span className="text-[9px] text-gray-600 font-bold">{devs.length}</span>}
                        </div>
                        {devs.slice(0, 3).map(ev => {
                          const s = getStyle(ev);
                          const prog = getProgress(ev.id);
                          const overdue = isOverdue(ev);
                          return (
                            <div
                              key={ev.id}
                              onClick={e => { e.stopPropagation(); if (ev._isProject) nav(`/projetos/${ev._projectId}`); else setViewEv(ev); }}
                              style={{ borderLeftColor: overdue ? '#EF4444' : s.color, background: (overdue ? '#EF4444' : s.color) + '18' }}
                              className={`text-[10px] font-bold text-white/80 border-l-2 px-1 py-0.5 mb-0.5 rounded-r truncate hover:brightness-125 transition-all cursor-pointer active:scale-95 ${ev.status === 'concluido' || ev.status === 'cancelado' ? 'line-through opacity-50' : ''} ${ev._isProject ? 'italic' : ''}`}
                            >
                              {s.emoji} {ev.title}{prog ? <span className="ml-1 text-[8px] opacity-60">{prog.pct}%</span> : null}
                            </div>
                          );
                        })}
                        {devs.length > 3 && <span className="text-[9px] text-gray-500 font-bold">+{devs.length - 3}</span>}
                      </div>
                    );
                  })}
                </div>
                </div>{/* /overflow-x-auto */}
              </div>

              {/* Painel lateral */}
              <div className="space-y-5">
                {/* Dia selecionado */}
                <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl">
                  <h3 className="font-bold text-base mb-2 capitalize">
                    {selDate
                      ? new Date(selDate + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
                      : 'Selecione um dia'}
                  </h3>
                  {selDate && selEvs.length === 0 && (
                    <p className="text-gray-500 text-sm py-4 text-center">
                      Nenhum evento.{' '}
                      <button onClick={() => { setShowModal(true); setNf({ ...EMPTY_FORM, event_date: selDate }); }} className="text-ohmega-green hover:underline font-bold">+ Criar</button>
                    </p>
                  )}
                  <div className="space-y-2 max-h-[260px] overflow-y-auto mt-2">
                    {selEvs.map(ev => {
                      const s = getStyle(ev);
                      const prio = PRIORITIES.find(p => p.key === (ev.priority ?? 'media'));
                      const prog = getProgress(ev.id);
                      const overdue = isOverdue(ev);
                      return (
                        <div
                          key={ev.id}
                          onClick={() => ev._isProject ? nav(`/projetos/${ev._projectId}`) : setViewEv(ev)}
                          style={{ borderLeftColor: overdue ? '#EF4444' : s.color }}
                          className={`p-3 rounded-xl bg-[#121212] border border-gray-800 border-l-4 hover:bg-[#1a1a1a] transition cursor-pointer group ${ev.status === 'concluido' ? 'opacity-60' : ''} ${overdue ? 'border-red-500/20' : ''} ${ev._isProject ? 'border-dashed' : ''}`}
                        >
                          <div className="flex justify-between items-start">
                            <h4 className={`font-bold text-sm group-hover:text-ohmega-green transition ${ev.status === 'concluido' ? 'line-through' : ''}`}>{s.emoji} {ev.title}</h4>
                            {ev._isProject ? <ExternalLink className="w-3.5 h-3.5 text-orange-400 opacity-0 group-hover:opacity-100 transition flex-shrink-0" /> : <Eye className="w-3.5 h-3.5 text-gray-600 opacity-0 group-hover:opacity-100 transition flex-shrink-0" />}
                          </div>
                          <div className="flex gap-2 mt-1 flex-wrap">
                            {ev._isProject && <span className="text-[10px] font-bold text-orange-400 bg-orange-400/10 px-1.5 py-0.5 rounded-full">Projeto</span>}
                            {ev.start_time && <span className="text-[10px] text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" />{fmtTime(ev.start_time)}{ev.end_time && ` - ${fmtTime(ev.end_time)}`}</span>}
                            {prio && <span className={`text-[10px] font-bold ${prio.c}`}>{prio.label}</span>}
                            {overdue && <span className="text-[10px] font-bold text-red-400">⚠️ Atrasado</span>}
                          </div>
                          {prog && (
                            <div className="mt-2">
                              <div className="w-full bg-gray-800 rounded-full h-1.5">
                                <div className="h-1.5 rounded-full transition-all" style={{ width: prog.pct + '%', backgroundColor: s.color }} />
                              </div>
                              <span className="text-[9px] text-gray-500">{prog.done}/{prog.total} concluídos</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Próximos */}
                <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl">
                  <h3 className="font-bold text-base mb-4">Próximos Eventos</h3>
                  <div className="space-y-2 max-h-[280px] overflow-y-auto">
                    {uniqueUpcoming.slice(0, 8).map(ev => {
                      const s = getStyle(ev);
                      const prio = PRIORITIES.find(p => p.key === (ev.priority ?? 'media'));
                      return (
                        <div
                          key={ev.id}
                          onClick={() => {
                            if (ev._isProject) { nav(`/projetos/${ev._projectId}`); return; }
                            setSelDate(ev.event_date);
                            const p = ev.event_date.split('-');
                            setCurDate(new Date(+p[0], +p[1] - 1, 1));
                            setViewEv(ev);
                          }}
                          className="flex gap-3 items-start p-2 rounded-xl hover:bg-[#121212] transition cursor-pointer group"
                        >
                          <div className="w-2 h-2 mt-2 rounded-full flex-shrink-0" style={{ backgroundColor: s.color, boxShadow: `0 0 6px ${s.color}` }} />
                          <div className="flex-1 min-w-0">
                            <h5 className={`font-bold text-sm truncate group-hover:text-ohmega-green transition ${ev.status === 'concluido' ? 'line-through opacity-50' : ''}`}>{s.emoji} {ev.title}</h5>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-[10px] text-gray-500">{new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}{ev.start_time && ` • ${fmtTime(ev.start_time)}`}</p>
                              {ev._isProject && <span className="text-[9px] font-bold text-orange-400">Projeto</span>}
                              {!ev._isProject && prio && <span className={`text-[9px] font-bold ${prio.c}`}>{prio.label}</span>}
                            </div>
                          </div>
                          {ev._isProject
                            ? <ExternalLink className="w-3 h-3 text-orange-400/40 group-hover:text-orange-400 mt-1.5 flex-shrink-0 transition" />
                            : ev.recurrence_type !== 'none' && <Repeat className="w-3 h-3 text-gray-600 mt-1.5 flex-shrink-0" />
                          }
                        </div>
                      );
                    })}
                    {uniqueUpcoming.length === 0 && <p className="text-gray-500 text-sm text-center py-4">Nenhum evento futuro 🎯</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── MODO LISTA ────────────────────────────────── */}
          {viewMode === 'list' && (
            <div className="space-y-8 animate-fade-in-up">
              {Object.keys(listByMonth).length === 0 && (
                <div className="text-center py-20 text-gray-600">
                  <CalendarIcon className="w-16 h-16 mx-auto mb-4 opacity-40" />
                  <p className="text-lg font-bold">Nenhum evento encontrado</p>
                  <p className="text-sm mt-1">Tente remover os filtros ou criar um novo evento.</p>
                </div>
              )}
              {Object.entries(listByMonth).map(([month, evs]) => (
                <div key={month}>
                  <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-ohmega-green" />
                    {month}
                  </h3>
                  <div className="space-y-3">
                    {evs.map(ev => {
                      const s = getStyle(ev);
                      const prog = getProgress(ev.id);
                      const prio = PRIORITIES.find(p => p.key === (ev.priority ?? 'media'));
                      const stat = STATUSES.find(st => st.key === (ev.status ?? 'pendente'));
                      const overdue = isOverdue(ev);
                      const mems = getMembers(ev.id);
                      return (
                        <div
                          key={ev.id}
                          onClick={() => ev._isProject ? nav(`/projetos/${ev._projectId}`) : setViewEv(ev)}
                          style={{ borderLeftColor: overdue ? '#EF4444' : s.color }}
                          className={`bg-[#161616] border border-gray-800 border-l-4 rounded-2xl p-5 hover:bg-[#1a1a1a] transition cursor-pointer group flex items-start gap-5 ${ev.status === 'concluido' ? 'opacity-60' : ''} ${ev._isProject ? 'border-dashed' : ''}`}
                        >
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ backgroundColor: s.color + '20' }}>
                            {s.emoji}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start gap-3 flex-wrap">
                              <h4 className={`font-extrabold text-base group-hover:text-ohmega-green transition ${ev.status === 'concluido' ? 'line-through' : ''}`}>{ev.title}</h4>
                              {ev._isProject && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-400/10 text-orange-400">Projeto</span>}
                              {!ev._isProject && prio && <span className={`text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 ${prio.c}`}>{prio.label}</span>}
                              {!ev._isProject && stat && <span className={`text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 ${stat.c}`}>{stat.label}</span>}
                              {overdue && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-400">⚠️ Atrasado</span>}
                            </div>
                            <div className="flex gap-4 mt-1.5 flex-wrap text-xs text-gray-500">
                              <span className="capitalize flex items-center gap-1">
                                <CalendarIcon className="w-3 h-3" />
                                {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                              </span>
                              {ev.start_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmtTime(ev.start_time)}{ev.end_time && ` - ${fmtTime(ev.end_time)}`}</span>}
                              {!ev._isProject && ev.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{ev.location}</span>}
                              {!ev._isProject && mems.length > 0 && <span className="flex items-center gap-1"><UsersIcon className="w-3 h-3" />{mems.length} membro{mems.length > 1 ? 's' : ''}</span>}
                            </div>
                            {ev.description && <p className="text-xs text-gray-600 mt-1.5 truncate">{ev.description}</p>}
                            {!ev._isProject && prog && (
                              <div className="mt-3 flex items-center gap-3">
                                <div className="flex-1 bg-gray-800 rounded-full h-1.5">
                                  <div className="h-1.5 rounded-full transition-all" style={{ width: prog.pct + '%', backgroundColor: s.color }} />
                                </div>
                                <span className="text-[10px] text-gray-500 flex-shrink-0">{prog.pct}% ({prog.done}/{prog.total})</span>
                              </div>
                            )}
                          </div>
                          {ev._isProject
                            ? <ExternalLink className="w-4 h-4 text-orange-400 opacity-0 group-hover:opacity-100 transition flex-shrink-0 mt-1" />
                            : <Eye className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100 transition flex-shrink-0 mt-1" />
                          }
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Modal Ver Evento ─────────────────────────── */}
        {viewEv && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setViewEv(null)} role="dialog" aria-modal="true" aria-label="Detalhes do evento">
            <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>
              {(() => {
                const s = getStyle(viewEv), mems = getMembers(viewEv.id), prog = getProgress(viewEv.id);
                const prio = PRIORITIES.find(p => p.key === (viewEv.priority ?? 'media'));
                const stat = STATUSES.find(x => x.key === (viewEv.status ?? 'pendente'));
                const canEdit = viewEv.created_by === profile?.id || canEditAnyEvent(profile?.role);
                const overdue = isOverdue(viewEv);
                return (
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-3xl">{s.emoji}</span>
                          <h2 className={`text-2xl font-bold ${viewEv.status === 'concluido' ? 'line-through opacity-60' : ''}`}>{viewEv.title}</h2>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <span className="px-3 py-1 rounded-full text-xs font-bold border" style={{ color: s.color, borderColor: s.color + '50', background: s.color + '15' }}>
                            {CATS.find(c => c.key === viewEv.event_type)?.label ?? viewEv.event_type}
                          </span>
                          {prio && <span className={`px-2 py-1 rounded-full text-xs font-bold ${prio.c} bg-white/5 border border-white/10`}>{prio.label}</span>}
                          {stat && <span className={`px-2 py-1 rounded-full text-xs font-bold ${stat.c} bg-white/5 border border-white/10`}>{stat.label}</span>}
                          {viewEv.recurrence_type !== 'none' && <span className="px-2 py-1 rounded-full text-xs font-bold text-gray-400 bg-white/5 border border-white/10 flex items-center gap-1"><Repeat className="w-3 h-3" />{RECUR.find(r => r.key === viewEv.recurrence_type)?.label}</span>}
                          {overdue && <span className="px-2 py-1 rounded-full text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20">⚠️ Atrasado</span>}
                        </div>
                      </div>
                      <button onClick={() => setViewEv(null)} className="text-gray-400 hover:text-white transition active:scale-90 ml-2"><X className="w-6 h-6" /></button>
                    </div>

                    {viewEv.description && <p className="text-gray-300 mb-4 bg-[#121212] p-4 rounded-xl border border-gray-800">{viewEv.description}</p>}

                    <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                      <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
                        <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1"><CalendarIcon className="w-3 h-3" />Data</div>
                        <p className="text-white capitalize">{new Date(viewEv.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                      </div>
                      {viewEv.start_time && <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
                        <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1"><Clock className="w-3 h-3" />Horário</div>
                        <p className="text-white">{fmtTime(viewEv.start_time)}{viewEv.end_time ? ` - ${fmtTime(viewEv.end_time)}` : ''}</p>
                      </div>}
                      {viewEv.location && <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
                        <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1"><MapPin className="w-3 h-3" />Local</div>
                        <p className="text-white">{viewEv.location}</p>
                      </div>}
                      <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
                        <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1"><UserIcon className="w-3 h-3" />Criado por</div>
                        <p className="text-white">{viewEv.created_by_name}</p>
                      </div>
                    </div>

                    {/* Status */}
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 font-bold uppercase mb-2">Alterar Status</p>
                      <div className="flex gap-2 flex-wrap">
                        {STATUSES.map(st => (
                          <button key={st.key} onClick={() => handleStatusChange(viewEv.id, st.key)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 hover:scale-[1.03] ${(viewEv.status ?? 'pendente') === st.key ? `${st.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>{st.label}</button>
                        ))}
                      </div>
                    </div>

                    {/* Membros */}
                    {mems.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-gray-500 font-bold uppercase mb-2">Membros Responsáveis</p>
                        {prog && <div className="mb-3">
                          <div className="w-full bg-gray-800 rounded-full h-2"><div className="h-2 rounded-full transition-all" style={{ width: prog.pct + '%', backgroundColor: s.color }} /></div>
                          <span className="text-xs text-gray-500">{prog.done}/{prog.total} concluídos ({prog.pct}%)</span>
                        </div>}
                        <div className="space-y-1">
                          {mems.map((m: any) => {
                            const user = allMembers.find(u => u.id === m.user_id);
                            return (
                              <div key={m.id} className="flex items-center gap-3 p-2 rounded-xl bg-[#121212] border border-gray-800">
                                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-xs font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
                                  {user?.avatar_url ? <img src={user.avatar_url} alt={user?.name ?? 'Avatar'} loading="lazy" className="w-full h-full object-cover" /> : user?.name?.charAt(0).toUpperCase() ?? '?'}
                                </div>
                                <span className={`flex-1 text-sm font-medium ${m.completed ? 'line-through text-gray-500' : 'text-white'}`}>{user?.name ?? 'Membro'}</span>
                                {m.completed && <span className="text-[10px] text-green-400 flex items-center gap-1"><CheckCheck className="w-3 h-3" />Concluído</span>}
                                {m.user_id === profile?.id && (
                                  <button onClick={() => handleComplete(viewEv.id)} className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all active:scale-95 ${m.completed ? 'text-gray-400 border-gray-700 hover:text-white' : 'text-ohmega-green border-ohmega-green/30 hover:bg-ohmega-green/10'}`}>
                                    {m.completed ? 'Desmarcar' : 'Concluir ✓'}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Ações */}
                    {canEdit && (
                      <div className="flex gap-3 mt-2">
                        <button onClick={() => openEdit(viewEv)} className="flex-1 flex items-center justify-center gap-2 bg-blue-500/10 text-blue-400 border border-blue-500/30 py-2.5 rounded-xl font-bold hover:bg-blue-500/20 transition-all active:scale-95">
                          <Edit2 className="w-4 h-4" />Editar
                        </button>
                        <button onClick={() => handleDelete(viewEv.id)} className="flex-1 flex items-center justify-center gap-2 bg-red-500/10 text-red-500 border border-red-500/30 py-2.5 rounded-xl font-bold hover:bg-red-500/20 transition-all active:scale-95">
                          <Trash2 className="w-4 h-4" />Apagar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* ── Modal Criar Evento ───────────────────────── */}
        {showModal && (
          <EventFormModal
            title="Criar Evento"
            form={nf}
            setForm={setNf}
            saving={saving}
            allMembers={allMembers}
            filtMembers={filtMembers}
            memberSearch={memberSearch}
            setMemberSearch={setMemberSearch}
            showEmoji={showEmoji}
            setShowEmoji={setShowEmoji}
            showColor={showColor}
            setShowColor={setShowColor}
            toggleMember={toggleMember}
            toggleAll={toggleAll}
            onClose={() => { setShowModal(false); setShowEmoji(false); setShowColor(false); }}
            onSubmit={handleCreate}
            submitLabel="Criar Evento"
          />
        )}

        {/* ── Modal Editar Evento ──────────────────────── */}
        {editEv && (
          <EventFormModal
            title={`Editar: ${editEv.title}`}
            form={editForm}
            setForm={setEditForm}
            saving={editSaving}
            allMembers={allMembers}
            filtMembers={allMembers.filter(m => m.name?.toLowerCase().includes(memberSearch.toLowerCase()) || m.email?.toLowerCase().includes(memberSearch.toLowerCase()))}
            memberSearch={memberSearch}
            setMemberSearch={setMemberSearch}
            showEmoji={showEditEmoji}
            setShowEmoji={setShowEditEmoji}
            showColor={showEditColor}
            setShowColor={setShowEditColor}
            toggleMember={(uid: string) => setEditForm(p => ({ ...p, selectedMembers: p.selectedMembers.includes(uid) ? p.selectedMembers.filter(x => x !== uid) : [...p.selectedMembers, uid] }))}
            toggleAll={() => setEditForm(p => ({ ...p, selectedMembers: p.selectedMembers.length === allMembers.length ? [] : allMembers.map(m => m.id) }))}
            onClose={() => { setEditEv(null); setShowEditEmoji(false); setShowEditColor(false); }}
            onSubmit={handleEdit}
            submitLabel="Salvar Alterações"
            isEdit
          />
        )}
      </main>

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!confirmDelete}
        title="Apagar Evento"
        message="Essa ação apagará o evento e todas as suas repetições. Não dá pra desfazer!"
        confirmLabel="Apagar"
        danger
        onConfirm={confirmDeleteAction}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

// ── Componente de formulário reutilizável ─────────────────────
function EventFormModal({ title, form, setForm, saving, allMembers, filtMembers, memberSearch, setMemberSearch, showEmoji, setShowEmoji, showColor, setShowColor, toggleMember, toggleAll, onClose, onSubmit, submitLabel, isEdit = false }: any) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="agenda-form-title">
      <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-800 flex justify-between items-center sticky top-0 bg-[#1e1e1e] z-10">
          <h2 id="agenda-form-title" className="text-xl font-bold">{form.custom_emoji || '📌'} {title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" aria-hidden="true" /></button>
        </div>
        <div className="p-6 space-y-4">
          <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Título do evento *" className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition" />

          <div className="grid grid-cols-4 gap-1.5">
            {CATS.map(c => (
              <button key={c.key} type="button" onClick={() => setForm({ ...form, event_type: c.key, custom_emoji: form.custom_emoji || c.emoji, custom_color: form.custom_color || c.color })}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${form.event_type === c.key ? 'ring-2 ring-ohmega-green bg-[#121212]' : 'bg-[#161616] border-gray-800 hover:border-gray-600'}`}
                style={form.event_type === c.key ? { borderColor: c.color, color: c.color } : {}}
              >
                <span>{c.emoji}</span><span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Emoji</label>
              <button type="button" onClick={() => { setShowEmoji(!showEmoji); setShowColor(false); }} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-left flex items-center gap-2 hover:border-gray-500 transition active:scale-95">
                <span className="text-xl">{form.custom_emoji || '📌'}</span><span className="text-gray-400 text-sm">Trocar</span>
              </button>
              {showEmoji && (
                <div className="absolute top-full left-0 mt-1 bg-[#1e1e1e] border border-gray-700 rounded-2xl p-3 shadow-2xl z-20 w-[260px]">
                  <div className="grid grid-cols-8 gap-1">
                    {EMOJIS.map(em => <button key={em} type="button" onClick={() => { setForm({ ...form, custom_emoji: em }); setShowEmoji(false); }} className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-700 transition text-base hover:scale-125 active:scale-95">{em}</button>)}
                  </div>
                </div>
              )}
            </div>
            <div className="relative">
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Cor</label>
              <button type="button" onClick={() => { setShowColor(!showColor); setShowEmoji(false); }} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-left flex items-center gap-2 hover:border-gray-500 transition active:scale-95">
                <div className="w-6 h-6 rounded-full border-2 border-white/20" style={{ backgroundColor: form.custom_color }} /><span className="text-gray-400 text-sm">Trocar</span>
              </button>
              {showColor && (
                <div className="absolute top-full right-0 mt-1 bg-[#1e1e1e] border border-gray-700 rounded-2xl p-3 shadow-2xl z-20 w-[220px]">
                  <div className="grid grid-cols-8 gap-1.5">
                    {COLORS.map(c => <button key={c} type="button" onClick={() => { setForm({ ...form, custom_color: c }); setShowColor(false); }} className={`w-6 h-6 rounded-full transition hover:scale-125 active:scale-95 ${form.custom_color === c ? 'ring-2 ring-white scale-110' : ''}`} style={{ backgroundColor: c }} />)}
                  </div>
                </div>
              )}
            </div>
          </div>

          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descrição (opcional)" rows={2} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none" />

          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs font-semibold text-gray-400 mb-1 block">Data *</label><input type="date" value={form.event_date} onChange={e => setForm({ ...form, event_date: e.target.value })} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white" /></div>
            <div><label className="text-xs font-semibold text-gray-400 mb-1 block">Início</label><input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white" /></div>
            <div><label className="text-xs font-semibold text-gray-400 mb-1 block">Fim</label><input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white" /></div>
          </div>

          <input type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="📍 Local (opcional)" className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition" />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Prioridade</label>
              <div className="flex gap-2">
                {PRIORITIES.map(p => <button key={p.key} type="button" onClick={() => setForm({ ...form, priority: p.key })} className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.priority === p.key ? `${p.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>{p.label}</button>)}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none transition">
                {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {/* Recorrência */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4">
            <label className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-1 block"><Repeat className="w-3 h-3" />Repetição</label>
            <div className="flex gap-2 flex-wrap">
              {RECUR.map(r => <button key={r.key} type="button" onClick={() => setForm({ ...form, recurrence_type: r.key })} className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.recurrence_type === r.key ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'bg-[#121212] border-gray-800 text-gray-400 hover:border-gray-600'}`}>{r.label}</button>)}
            </div>
            {form.recurrence_type !== 'none' && (
              <div className="mt-3 flex items-center gap-2">
                <label className="text-xs text-gray-500 flex-shrink-0">Repetir até:</label>
                <input type="date" value={form.recurrence_end_date} onChange={e => setForm({ ...form, recurrence_end_date: e.target.value })} className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition" />
              </div>
            )}
          </div>

          {/* Membros */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4">
            <div className="flex justify-between items-center mb-3">
              <label className="text-xs font-semibold text-gray-400 flex items-center gap-1"><UsersIcon className="w-3 h-3" />Membros Responsáveis ({form.selectedMembers.length})</label>
              <button type="button" onClick={toggleAll} className="text-xs text-ohmega-green hover:underline font-bold">{form.selectedMembers.length === allMembers.length ? 'Desmarcar todos' : 'Marcar todos'}</button>
            </div>
            <div className="relative mb-2">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={memberSearch} onChange={e => setMemberSearch(e.target.value)} placeholder="Buscar membro..." className="w-full bg-[#121212] border border-gray-700 rounded-xl pl-9 pr-4 py-2 text-sm focus:border-ohmega-green outline-none transition" />
            </div>
            <div className="max-h-[150px] overflow-y-auto space-y-1">
              {filtMembers.map((m: any) => (
                <button key={m.id} type="button" onClick={() => toggleMember(m.id)} className={`flex items-center gap-3 w-full p-2 rounded-xl text-left transition-all active:scale-[0.98] ${form.selectedMembers.includes(m.id) ? 'bg-ohmega-green/10 border border-ohmega-green/30' : 'bg-[#121212] border border-transparent hover:border-gray-700'}`}>
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition ${form.selectedMembers.includes(m.id) ? 'bg-ohmega-green border-ohmega-green' : 'border-gray-600'}`}>
                    {form.selectedMembers.includes(m.id) && <Check className="w-3 h-3 text-ohmega-dark" />}
                  </div>
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[10px] font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
                    {m.avatar_url ? <img src={m.avatar_url} alt={m.name ?? 'Avatar'} loading="lazy" className="w-full h-full object-cover" /> : m.name?.charAt(0).toUpperCase() ?? '?'}
                  </div>
                  <span className="text-sm font-medium truncate">{m.name ?? m.email}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Notificações */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4">
            <label className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-1 block"><AlertTriangle className="w-3 h-3" />Notificações (E-mail)</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition">
                <input type="checkbox" checked={form.notify_1w} onChange={e => setForm({ ...form, notify_1w: e.target.checked })} className="accent-ohmega-green w-4 h-4" />1 semana antes
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition">
                <input type="checkbox" checked={form.notify_1d} onChange={e => setForm({ ...form, notify_1d: e.target.checked })} className="accent-ohmega-green w-4 h-4" />1 dia antes
              </label>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-[#121212] border border-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase font-bold mb-2 tracking-wider">Preview</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: (form.custom_color ?? '#6B7280') + '20' }}>{form.custom_emoji ?? '📌'}</div>
              <div>
                <p className="font-bold">{form.title || 'Título'}</p>
                <p className="text-xs text-gray-500">
                  {form.event_date ? new Date(form.event_date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Sem data'}
                  {form.start_time && ` • ${form.start_time}`}
                  {form.recurrence_type !== 'none' && ` • ${RECUR.find(r => r.key === form.recurrence_type)?.label}`}
                  {form.selectedMembers.length > 0 && ` • ${form.selectedMembers.length} membro(s)`}
                </p>
              </div>
            </div>
          </div>

          <button onClick={onSubmit} disabled={saving || !form.title || !form.event_date} className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] transition-all disabled:opacity-50 active:scale-[0.98] text-base">
            {saving ? (isEdit ? 'Salvando...' : 'Criando na fé... ⚡') : `${submitLabel} ${form.custom_emoji ?? '📌'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

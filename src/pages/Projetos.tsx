import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersistentState } from '../hooks/usePersistentState';
import { projetoSchema, getFirstZodError } from '../lib/schemas';
import { useKeyPress } from '../hooks/useKeyPress';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { useProfile } from '../features/auth/useAuth';
import { logAudit } from '../lib/audit';
import { isApproved } from '../lib/permissions';
import {
  isGuestProfile,
  isPublicEvaluationMode,
  REGIMENTO_INTERNO_PDF_URL,
} from '../lib/publicMode';
import {
  getPublicShowcaseBundle,
  getShowcaseProjectById,
  isShowcaseProjectId,
  type ShowcaseProjectDetail,
} from '../lib/publicShowcase';
import { useShell } from '../components/shellState';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import {
  FolderKanban, Plus, X, Search, Trash2, ChevronRight,
  Clock, Calendar, LayoutGrid, List, Menu,
  Pencil, Copy, UserCheck, ArrowLeft, FileText,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const TYPES = [
  { key: 'projeto',   label: 'Projeto',   color: '#3B82F6', emoji: '🚀', desc: 'Desenvolvimento, implementação ou produto final',   defaultColor: '#3B82F6' },
  { key: 'atividade', label: 'Atividade', color: '#10B981', emoji: '⚡', desc: 'Tarefa pontual, workshop, evento ou treinamento',   defaultColor: '#10B981' },
  { key: 'pesquisa',  label: 'Pesquisa',  color: '#8B5CF6', emoji: '🔬', desc: 'Artigo científico, estudo técnico ou levantamento', defaultColor: '#8B5CF6' },
];

const STATUSES = [
  { key: 'ativo',     label: 'Ativo',     color: 'text-ohmega-green', bg: 'bg-ohmega-green/10', border: 'border-ohmega-green/30', dot: '#00FFA3' },
  { key: 'pausado',   label: 'Pausado',   color: 'text-yellow-400',   bg: 'bg-yellow-400/10',   border: 'border-yellow-400/30',   dot: '#FBBF24' },
  { key: 'concluido', label: 'Concluído', color: 'text-blue-400',     bg: 'bg-blue-400/10',     border: 'border-blue-400/30',     dot: '#60A5FA' },
  { key: 'cancelado', label: 'Cancelado', color: 'text-red-400',      bg: 'bg-red-400/10',      border: 'border-red-400/30',      dot: '#F87171' },
];

const PRIORITIES = [
  { key: 'alta',  label: '🔴 Alta',  c: 'text-red-400' },
  { key: 'media', label: '🟡 Média', c: 'text-yellow-400' },
  { key: 'baixa', label: '🟢 Baixa', c: 'text-green-400' },
];

const COLORS = [
  '#00FFA3','#3B82F6','#8B5CF6','#F59E0B','#EF4444',
  '#EC4899','#14B8A6','#F97316','#06B6D4','#A855F7',
];

const EMPTY_FORM = {
  title: '', description: '', type: 'projeto', status: 'ativo',
  priority: 'media', start_date: '', end_date: '',
  estimated_hours: '', cover_color: '#3B82F6',
  reviewer_id: '', reviewer_name: '',
};

const getStatusCfg = (s: string) => STATUSES.find(x => x.key === s) ?? STATUSES[0];
const getTypeCfg   = (t: string) => TYPES.find(x => x.key === t)   ?? TYPES[0];

export default function Projetos() {
  const nav = useNavigate();
  useDocumentTitle('Projetos e Atividades');
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const { toggleSidebar } = useShell();
  const isPublicGuest = isPublicEvaluationMode() && isGuestProfile(profile);
  const [selectedShowcase, setSelectedShowcase] = useState<ShowcaseProjectDetail | null>(null);
  const [loading, setLoading]             = useState(true);
  const [projects, setProjects]           = useState<any[]>([]);
  const [allUsers, setAllUsers]           = useState<any[]>([]);
  const [taskCounts, setTaskCounts]       = useState<Record<string, { total: number; done: number }>>({});
  const [memberCounts, setMemberCounts]   = useState<Record<string, number>>({});
  const [search, setSearch]               = useState('');
  const [filterStatus, setFilterStatus]   = useState('all');
  const [filterType, setFilterType]       = useState('all');
  const [showModal, setShowModal]         = useState(false);
  useKeyPress('Escape', () => setShowModal(false), showModal);
  const [formStep, setFormStep]           = useState<0 | 1>(0);
  const [form, setForm, clearFormDraft]   = usePersistentState('projeto_rascunho', { ...EMPTY_FORM });
  const [saving, setSaving]               = useState(false);
  const [confirmDel, setConfirmDel]       = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<any | null>(null);
  const [editForm, setEditForm]           = useState({ ...EMPTY_FORM });
  const [savingEdit, setSavingEdit]       = useState(false);
  const [viewMode, setViewMode]           = useState<'grid' | 'list'>(() =>
    (localStorage.getItem('projetos_view') as 'grid' | 'list') ?? 'grid'
  );
  const [sortBy, setSortBy] = useState(() => localStorage.getItem('projetos_sort') ?? 'recent');
  const fetchAll = useCallback(async () => {
    const [projRes, tasksRes, membersRes, usersRes] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('project_tasks').select('project_id, status'),
      supabase.from('project_members').select('project_id'),
      supabase.from('users').select('id,name,role').neq('role', 'public'),
    ]);

    if (isPublicGuest && (!projRes.data || projRes.data.length === 0)) {
      const showcase = getPublicShowcaseBundle();
      setProjects(showcase.projects);
      setTaskCounts(showcase.taskCounts);
      setMemberCounts(showcase.memberCounts);
      setAllUsers([]);
      setLoading(false);
      return;
    }

    if (projRes.data)   setProjects(projRes.data);
    if (usersRes.data)  setAllUsers(usersRes.data);

    if (tasksRes.data) {
      const counts: Record<string, { total: number; done: number }> = {};
      tasksRes.data.forEach((t: any) => {
        if (!counts[t.project_id]) counts[t.project_id] = { total: 0, done: 0 };
        counts[t.project_id].total++;
        if (t.status === 'concluida') counts[t.project_id].done++;
      });
      setTaskCounts(counts);
    }
    if (membersRes.data) {
      const mc: Record<string, number> = {};
      membersRes.data.forEach((m: any) => { mc[m.project_id] = (mc[m.project_id] ?? 0) + 1; });
      setMemberCounts(mc);
    }
    setLoading(false);
  }, [isPublicGuest]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const canManage = isApproved(profile?.role) && !isPublicGuest;

  const openProject = (projId: string) => {
    if (isShowcaseProjectId(projId)) {
      const detail = getShowcaseProjectById(projId);
      if (detail) {
        setSelectedShowcase(detail);
        return;
      }
    }
    nav(`/projetos/${projId}`);
  };

  const exportPDF = () => {
    const getStatusLabel = (s: string) => STATUSES.find(x => x.key === s)?.label ?? s;
    const getTypeLabel   = (t: string) => TYPES.find(x => x.key === t)?.label ?? t;
    const getPrioLabel   = (p: string) => PRIORITIES.find(x => x.key === p)?.label.replace(/🔴|🟡|🟢\s*/u, '') ?? p;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Projetos e Atividades — Ohmega', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')}  |  Total: ${projects.length} registros`, 14, 26);
    autoTable(doc, {
      startY: 32,
      head: [['Título', 'Tipo', 'Status', 'Prioridade', 'Tarefas', 'Início']],
      body: projects.map(p => [
        p.title ?? '',
        getTypeLabel(p.type),
        getStatusLabel(p.status),
        getPrioLabel(p.priority),
        taskCounts[p.id] ? `${taskCounts[p.id].done}/${taskCounts[p.id].total}` : '0/0',
        p.start_date ? new Date(p.start_date + 'T00:00:00').toLocaleDateString('pt-BR') : '—',
      ]),
      headStyles: { fillColor: [0, 100, 60] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      styles: { fontSize: 9 },
    });
    doc.save(`ohmega-projetos-${new Date().toISOString().split('T')[0]}.pdf`);
    addToast('PDF exportado! 📄');
  };

  const openNewModal = () => {
    clearFormDraft();
    setFormStep(0);
    setShowModal(true);
  };

  const selectType = (typeKey: string) => {
    const t = TYPES.find(x => x.key === typeKey)!;
    setForm(prev => ({ ...prev, type: typeKey, cover_color: t.defaultColor }));
    setFormStep(1);
  };

  const handleCreate = async () => {
    const validationError = getFirstZodError(projetoSchema, form);
    if (validationError) { addToast(validationError); return; }
    setSaving(true);
    try {
      const { data, error } = await supabase.from('projects').insert({
        title: form.title, description: form.description || null,
        type: form.type, status: form.status, priority: form.priority,
        start_date: form.start_date || null, end_date: form.end_date || null,
        estimated_hours: form.estimated_hours ? parseFloat(form.estimated_hours) : null,
        cover_color: form.cover_color,
        reviewer_id: form.reviewer_id || null, reviewer_name: form.reviewer_name || null,
        created_by: profile.id, created_by_name: profile.name,
      }).select().single();
      if (error) throw error;

      if (data) {
        const evs: any[] = [];
        if (form.end_date) evs.push({
          title: form.title, description: form.description || `Prazo: ${form.title}`,
          event_date: form.end_date, event_type: 'entrega_projeto', priority: form.priority,
          status: 'pendente', created_by: profile.id, created_by_name: profile.name, recurrence_type: 'none',
        });
        if (form.start_date && form.start_date !== form.end_date) evs.push({
          title: `Início: ${form.title}`, description: `Início: ${form.title}`,
          event_date: form.start_date, event_type: 'atividade', priority: form.priority,
          status: 'pendente', created_by: profile.id, created_by_name: profile.name, recurrence_type: 'none',
        });
        if (evs.length > 0) await supabase.from('events').insert(evs);
      }

      const ty = getTypeCfg(form.type);
      await logAudit('Criou projeto', `${ty.emoji} ${form.title}`, 'project', data?.id);
      addToast(form.end_date ? `${ty.emoji} Criado e adicionado à agenda! 📅` : `${ty.emoji} ${ty.label} criado com sucesso!`);
      setShowModal(false);
      clearFormDraft();
      fetchAll();
    } catch (e: any) {
      addToast('⚡ Curto-circuito! ' + e.message, 'error');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    await supabase.from('projects').delete().eq('id', confirmDel);
    await logAudit('Apagou projeto', 'ID: ' + confirmDel, 'project', confirmDel);
    setConfirmDel(null);
    addToast('Registro removido.', 'warning');
    fetchAll();
  };

  const openEdit = (proj: any) => {
    setEditForm({
      title: proj.title ?? '', description: proj.description ?? '',
      type: proj.type ?? 'projeto', status: proj.status ?? 'ativo',
      priority: proj.priority ?? 'media', start_date: proj.start_date ?? '',
      end_date: proj.end_date ?? '', estimated_hours: proj.estimated_hours?.toString() ?? '',
      cover_color: proj.cover_color ?? '#3B82F6',
      reviewer_id: proj.reviewer_id ?? '', reviewer_name: proj.reviewer_name ?? '',
    });
    setEditingProject(proj);
  };

  const handleEdit = async () => {
    if (!editingProject || !editForm.title) return;
    setSavingEdit(true);
    try {
      await supabase.from('projects').update({
        title: editForm.title, description: editForm.description || null,
        type: editForm.type, status: editForm.status, priority: editForm.priority,
        start_date: editForm.start_date || null, end_date: editForm.end_date || null,
        estimated_hours: editForm.estimated_hours ? parseFloat(editForm.estimated_hours) : null,
        cover_color: editForm.cover_color,
        reviewer_id: editForm.reviewer_id || null, reviewer_name: editForm.reviewer_name || null,
      }).eq('id', editingProject.id);
      await logAudit('Editou projeto', editForm.title, 'project', editingProject.id);
      addToast('Atualizado! ⚡');
      setEditingProject(null);
      fetchAll();
    } catch (e: any) {
      addToast('Erro: ' + e.message, 'error');
    } finally { setSavingEdit(false); }
  };

  const handleClone = async (proj: any) => {
    try {
      const { data, error } = await supabase.from('projects').insert({
        title: proj.title + ' (cópia)', description: proj.description,
        type: proj.type, status: 'ativo', priority: proj.priority,
        start_date: proj.start_date, end_date: proj.end_date,
        estimated_hours: proj.estimated_hours, cover_color: proj.cover_color,
        reviewer_id: proj.reviewer_id, reviewer_name: proj.reviewer_name,
        created_by: profile.id, created_by_name: profile.name,
      }).select().single();
      if (error) throw error;
      await logAudit('Clonou projeto', proj.title, 'project', data?.id);
      addToast('Clonado! 📋');
      fetchAll();
    } catch (e: any) { addToast('Erro: ' + e.message, 'error'); }
  };

  const filtered = projects
    .filter(p => {
      const ms  = !search || p.title?.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase());
      const mst = filterStatus === 'all' || p.status === filterStatus;
      const mty = filterType   === 'all' || p.type   === filterType;
      return ms && mst && mty;
    })
    .sort((a, b) => {
      if (sortBy === 'name')     return a.title.localeCompare(b.title);
      if (sortBy === 'priority') return ['alta','media','baixa'].indexOf(a.priority) - ['alta','media','baixa'].indexOf(b.priority);
      if (sortBy === 'progress') {
        const pa = taskCounts[a.id], pb = taskCounts[b.id];
        return (pb?.total ? pb.done / pb.total : 0) - (pa?.total ? pa.done / pa.total : 0);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  // ── Formulário reutilizável (criar + editar) ──────────────
  const renderFormFields = (f: typeof EMPTY_FORM, setF: (v: typeof EMPTY_FORM) => void) => {
    const ty = getTypeCfg(f.type);
    const showDates    = f.type === 'projeto' || f.type === 'pesquisa';
    const showHours    = f.type === 'projeto' || f.type === 'pesquisa';
    const showReviewer = f.type === 'projeto' || f.type === 'pesquisa';
    const showStatus   = f.type === 'projeto' || f.type === 'pesquisa';
    const reviewerLabel  = f.type === 'pesquisa' ? 'Orientador(a)' : 'Revisor / Supervisor';
    const endDateLabel   = f.type === 'competicao' ? 'Data da competição' : f.type === 'atividade' ? 'Prazo' : 'Prazo final';

    return (
      <div className="space-y-5">
        {/* Preview live */}
        <div className="rounded-xl overflow-hidden border border-gray-700">
          <div className="h-2" style={{ backgroundColor: f.cover_color }} />
          <div className="px-4 py-3 bg-[#121212] flex items-center gap-3">
            <span className="text-2xl">{ty.emoji}</span>
            <div>
              <p className="font-bold text-white text-sm">{f.title || `Novo ${ty.label}`}</p>
              <p className="text-[10px] text-gray-500">{ty.desc}</p>
            </div>
          </div>
        </div>

        <input type="text" value={f.title} onChange={e => setF({ ...f, title: e.target.value })}
          placeholder={`Nome d${f.type === 'atividade' ? 'a' : f.type === 'pesquisa' ? 'a' : 'o'} ${ty.label} *`}
          autoFocus
          className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-white" />

        <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })}
          placeholder="Descrição (opcional)" rows={2}
          className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none text-white" />

        {/* Prioridade */}
        <div>
          <label className="text-xs font-semibold text-gray-400 mb-2 block">Prioridade</label>
          <div className="flex gap-2">
            {PRIORITIES.map(p => (
              <button key={p.key} type="button" onClick={() => setF({ ...f, priority: p.key })}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${f.priority === p.key ? `${p.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status (só projeto/pesquisa) */}
        {showStatus && (
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">Status</label>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map(s => (
                <button key={s.key} type="button" onClick={() => setF({ ...f, status: s.key })}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all active:scale-95 ${f.status === s.key ? `${s.color} ${s.bg} ${s.border}` : 'bg-[#161616] border-gray-800 text-gray-400 hover:border-gray-600'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Datas */}
        <div className={showDates ? 'grid grid-cols-2 gap-3' : ''}>
          {showDates && (
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Início</label>
              <input type="date" value={f.start_date} onChange={e => setF({ ...f, start_date: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none transition" />
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block">{endDateLabel}</label>
            <input type="date" value={f.end_date} onChange={e => setF({ ...f, end_date: e.target.value })}
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none transition" />
          </div>
        </div>

        {/* Horas (projeto/pesquisa) */}
        {showHours && (
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block">Horas estimadas</label>
            <input type="number" min={0} step={0.5} value={f.estimated_hours}
              onChange={e => setF({ ...f, estimated_hours: e.target.value })} placeholder="Ex: 40"
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-2.5 text-white focus:border-ohmega-green outline-none transition" />
          </div>
        )}

        {/* Revisor / Orientador */}
        {showReviewer && (
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" />{reviewerLabel}
            </label>
            <select value={f.reviewer_id} onChange={e => {
              const user = allUsers.find(u => u.id === e.target.value);
              setF({ ...f, reviewer_id: e.target.value, reviewer_name: user?.name ?? '' });
            }} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none">
              <option value="">Sem {f.type === 'pesquisa' ? 'orientador' : 'revisor'}</option>
              {allUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
            </select>
          </div>
        )}

        {/* Cor */}
        <div>
          <label className="text-xs font-semibold text-gray-400 mb-2 block">Cor do card</label>
          <div className="flex gap-2 flex-wrap">
            {COLORS.map(c => (
              <button key={c} type="button" onClick={() => setF({ ...f, cover_color: c })}
                className={`w-8 h-8 rounded-full transition-all hover:scale-125 active:scale-95 ${f.cover_color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1e1e1e] scale-110' : ''}`}
                style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
      </div>
    );
  };

  if (loading) return (
    <div className="flex-1 h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Inicializando o lab...</p>
    </div>
  );

  const typeCounts = TYPES.map(t => ({ ...t, count: projects.filter(p => p.type === t.key).length }));

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-6xl mx-auto p-4 md:p-8">

          {isPublicGuest && (
            <div className="mb-6 flex flex-col gap-3 rounded-card border border-ohmega-green/30 bg-ohmega-green/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ohmega-green">
                  Modo de Consulta Pública
                </p>
                <p className="mt-0.5 text-sm text-soft">
                  Dados institucionais abertos para avaliação. Nenhuma credencial é necessária para consultar os projetos.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => nav('/agendamento')}
                  className="btn-primary text-xs"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Agendar Laboratório
                </button>
                <a
                  href={REGIMENTO_INTERNO_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-xs"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Regimento Interno (PDF)
                </a>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex justify-between items-start mb-6 md:mb-8 animate-fade-in-up flex-wrap gap-4">
            <div className="flex items-start gap-3">
              <button onClick={toggleSidebar} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition mt-0.5">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
                    <FolderKanban className="w-4 h-4 md:w-5 md:h-5 text-ohmega-green" />
                  </div>
                  Projetos e Atividades
                </h1>
                <p className="text-gray-400 mt-1 text-sm">Projetos, pesquisas, atividades e competições da equipe. 🔋</p>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={exportPDF} aria-label="Exportar PDF"
                className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95">
                <FileText className="w-4 h-4" />Exportar PDF
              </button>
              {canManage && (
                <button onClick={openNewModal}
                  className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 md:px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] hover:scale-105 active:scale-95 transition-all text-sm">
                  <Plus className="w-4 h-4" />Novo Registro
                </button>
              )}
            </div>
          </div>

          {/* Stats por tipo — clicável para filtrar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6 animate-fade-in-up">
            {typeCounts.map(t => (
              <button key={t.key}
                onClick={() => setFilterType(filterType === t.key ? 'all' : t.key)}
                className="border rounded-2xl p-4 flex items-center gap-3 hover:scale-[1.02] transition-all text-left"
                style={{
                  backgroundColor: t.color + (filterType === t.key ? '20' : '10'),
                  borderColor: filterType === t.key ? t.color : t.color + '30',
                  boxShadow: filterType === t.key ? `0 0 12px ${t.color}30` : 'none',
                }}>
                <span className="text-2xl flex-shrink-0">{t.emoji}</span>
                <div>
                  <p className="text-xl font-extrabold" style={{ color: t.color }}>{t.count}</p>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-gray-500">{t.label}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Mini stats por status */}
          <div className="flex gap-3 mb-6 flex-wrap">
            {[
              { label: 'Total',      value: projects.length,                                       color: 'text-white' },
              { label: 'Ativos',     value: projects.filter(p => p.status === 'ativo').length,     color: 'text-ohmega-green' },
              { label: 'Concluídos', value: projects.filter(p => p.status === 'concluido').length, color: 'text-blue-400' },
              { label: 'Pausados',   value: projects.filter(p => p.status === 'pausado').length,   color: 'text-yellow-400' },
            ].map(s => (
              <div key={s.label} className="bg-[#161616] border border-gray-800 rounded-xl px-4 py-2 flex items-center gap-2">
                <span className={`text-lg font-extrabold ${s.color}`}>{s.value}</span>
                <span className="text-xs text-gray-500">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Filtros */}
          <div className="flex gap-3 mb-6 flex-wrap animate-fade-in-up">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition" />
            </div>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer">
              <option value="all">Todos os status</option>
              {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <select value={sortBy} onChange={e => { setSortBy(e.target.value); localStorage.setItem('projetos_sort', e.target.value); }}
              className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer">
              <option value="recent">Mais recentes</option>
              <option value="name">Nome A→Z</option>
              <option value="priority">Prioridade</option>
              <option value="progress">Progresso</option>
            </select>
            <div className="flex bg-[#161616] border border-gray-700 rounded-xl overflow-hidden">
              <button onClick={() => { setViewMode('grid'); localStorage.setItem('projetos_view', 'grid'); }}
                className={`px-3 py-2.5 transition ${viewMode === 'grid' ? 'bg-ohmega-green/15 text-ohmega-green' : 'text-gray-500 hover:text-white'}`}>
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button onClick={() => { setViewMode('list'); localStorage.setItem('projetos_view', 'list'); }}
                className={`px-3 py-2.5 transition ${viewMode === 'list' ? 'bg-ohmega-green/15 text-ohmega-green' : 'text-gray-500 hover:text-white'}`}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Empty state */}
          {filtered.length === 0 && (
            <div className="text-center py-24 animate-fade-in-up">
              <div className="text-6xl mb-4">🚀</div>
              <p className="text-gray-400 text-lg font-bold">Nenhum registro encontrado</p>
              <p className="text-gray-600 text-sm mt-2">
                {canManage
                  ? <>Clique em <span className="text-ohmega-green font-bold">+ Novo Registro</span> para criar!</>
                  : 'Nenhum projeto cadastrado ainda.'}
              </p>
            </div>
          )}

          {/* Grid / Lista */}
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5' : 'space-y-3'}>
            {filtered.map((proj, idx) => {
              const st    = getStatusCfg(proj.status);
              const ty    = getTypeCfg(proj.type);
              const tc    = taskCounts[proj.id];
              const mc    = memberCounts[proj.id] ?? 0;
              const pct   = tc && tc.total > 0 ? Math.round(tc.done / tc.total * 100) : 0;
              const prio  = PRIORITIES.find(p => p.key === proj.priority);
              const color = proj.cover_color ?? ty.color;
              const daysLeft = proj.end_date
                ? Math.ceil((new Date(proj.end_date).getTime() - Date.now()) / 86400000)
                : null;

              if (viewMode === 'list') return (
                <div key={proj.id}
                  className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden hover:border-gray-600 transition-all animate-fade-in-up group cursor-pointer"
                  style={{ animationDelay: `${Math.min(idx, 10) * 0.04}s`, borderLeftColor: color, borderLeftWidth: '4px' }}
                  onClick={() => openProject(proj.id)}>
                  <div className="p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                      style={{ backgroundColor: ty.color + '20' }}>
                      {ty.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-white group-hover:text-ohmega-green transition truncate">{proj.title}</h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0"
                          style={{ color: ty.color, borderColor: ty.color + '40', background: ty.color + '15' }}>
                          {ty.label}
                        </span>
                        <span className={`text-[10px] font-bold flex-shrink-0 ${st.color}`}>{st.label}</span>
                        {prio && <span className={`text-[10px] font-bold flex-shrink-0 ${prio.c}`}>{prio.label}</span>}
                      </div>
                      {proj.reviewer_name && (
                        <p className="text-[10px] text-gray-500 mt-0.5">
                          {proj.type === 'pesquisa' ? '🎓' : '👁️'} {proj.reviewer_name}
                        </p>
                      )}
                      {tc && tc.total > 0 && (
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="flex-1 h-1 bg-gray-800 rounded-full max-w-[120px]">
                            <div className="h-1 rounded-full" style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#00FFA3' : color }} />
                          </div>
                          <span className="text-[10px] text-gray-500">{pct}%</span>
                        </div>
                      )}
                    </div>
                    <div className="hidden md:flex items-center gap-4 text-xs text-gray-500 flex-shrink-0">
                      <span>{mc} membros</span>
                      <span>{tc?.total ?? 0} tarefas</span>
                      {daysLeft !== null && (
                        <span className={daysLeft < 0 ? 'text-red-400' : daysLeft <= 7 ? 'text-yellow-400' : 'text-gray-600'}>
                          {daysLeft < 0 ? `${Math.abs(daysLeft)}d atraso` : `${daysLeft}d`}
                        </span>
                      )}
                    </div>
                    {canManage && (
                      <div className="flex gap-1 flex-shrink-0">
                        <button onClick={e => { e.stopPropagation(); openEdit(proj); }}
                          className="p-2 rounded-xl text-gray-600 hover:text-blue-400 hover:bg-blue-400/10 transition active:scale-90">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={e => { e.stopPropagation(); handleClone(proj); }}
                          className="p-2 rounded-xl text-gray-600 hover:text-purple-400 hover:bg-purple-400/10 transition active:scale-90">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={e => { e.stopPropagation(); setConfirmDel(proj.id); }}
                          className="p-2 rounded-xl text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );

              return (
                <div key={proj.id}
                  className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden shadow-xl hover:border-gray-600 hover:shadow-[0_0_24px_rgba(0,0,0,0.4)] transition-all hover:-translate-y-0.5 animate-fade-in-up flex flex-col group"
                  style={{ animationDelay: `${idx * 0.05}s` }}>

                  {/* Faixa de cor */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: color }} />

                  {/* Header do card */}
                  <div className="px-5 pt-4 pb-0 flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                        style={{ backgroundColor: ty.color + '18' }}>
                        {ty.emoji}
                      </div>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: ty.color }}>{ty.label}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.dot }} />
                          <span className={`text-[10px] font-bold ${st.color}`}>{st.label}</span>
                        </div>
                      </div>
                    </div>
                    {prio && <span className={`text-[10px] font-bold mt-1 ${prio.c}`}>{prio.label}</span>}
                  </div>

                  <div className="p-5 flex flex-col gap-3 flex-1">
                    <div>
                      <h3 className="font-extrabold text-base text-white leading-snug group-hover:text-ohmega-green transition-colors line-clamp-2">{proj.title}</h3>
                      {proj.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{proj.description}</p>}
                    </div>

                    {/* Revisor / Orientador */}
                    {proj.reviewer_name && (
                      <div className="flex items-center gap-2 text-xs bg-white/3 rounded-lg px-2 py-1.5 border border-gray-800">
                        <UserCheck className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
                        <span className="text-gray-500">{proj.type === 'pesquisa' ? 'Orientador:' : 'Revisor:'}</span>
                        <span className="text-white font-semibold truncate">{proj.reviewer_name}</span>
                      </div>
                    )}

                    {/* Badge prazo */}
                    {daysLeft !== null && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border w-fit ${
                        daysLeft < 0 ? 'text-red-400 border-red-500/30 bg-red-500/10'
                        : daysLeft <= 7 ? 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10'
                        : 'text-gray-500 border-gray-700 bg-gray-800/50'
                      }`}>
                        📅 {daysLeft < 0 ? `${Math.abs(daysLeft)}d atrasado` : daysLeft === 0 ? 'Vence hoje!' : `${daysLeft}d restantes`}
                      </span>
                    )}

                    {/* Métricas */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-[#121212] rounded-xl p-2 border border-gray-800">
                        <p className="text-xs font-bold text-white">{mc}</p>
                        <p className="text-[9px] text-gray-600 uppercase">Membros</p>
                      </div>
                      <div className="bg-[#121212] rounded-xl p-2 border border-gray-800">
                        <p className="text-xs font-bold text-white">{tc?.total ?? 0}</p>
                        <p className="text-[9px] text-gray-600 uppercase">Tarefas</p>
                      </div>
                      <div className="bg-[#121212] rounded-xl p-2 border border-gray-800">
                        <p className="text-xs font-bold" style={{ color: pct === 100 ? '#00FFA3' : color }}>{pct}%</p>
                        <p className="text-[9px] text-gray-600 uppercase">Feito</p>
                      </div>
                    </div>

                    {tc && tc.total > 0 && (
                      <div className="w-full bg-gray-800 rounded-full h-1">
                        <div className="h-1 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#00FFA3' : color }} />
                      </div>
                    )}

                    {/* Datas / horas */}
                    <div className="flex gap-3 text-[10px] text-gray-600">
                      {proj.start_date && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(proj.start_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                        </span>
                      )}
                      {proj.estimated_hours && (
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{proj.estimated_hours}h est.</span>
                      )}
                    </div>

                    {/* Rodapé de ações */}
                    <div className="flex gap-2 pt-3 border-t border-gray-800 mt-auto">
                      <button onClick={() => openProject(proj.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 hover:brightness-110"
                        style={{ backgroundColor: color + '20', color, border: `1px solid ${color}40` }}>
                        <ChevronRight className="w-3.5 h-3.5" />Abrir
                      </button>
                      {canManage && (
                        <>
                          <button onClick={() => openEdit(proj)} title="Editar"
                            className="px-3 py-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/25 text-xs hover:bg-blue-500/20 transition active:scale-95">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleClone(proj)} title="Clonar"
                            className="px-3 py-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/25 text-xs hover:bg-purple-500/20 transition active:scale-95">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setConfirmDel(proj.id)} title="Apagar"
                            className="px-3 py-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/25 text-xs hover:bg-red-500/20 transition active:scale-95">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* ── Modal Criar ── */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>

            {/* Step 0 — Tipo */}
            {formStep === 0 && (
              <>
                <div className="p-6 border-b border-gray-800 flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold">Criar novo registro</h2>
                    <p className="text-sm text-gray-500 mt-1">Selecione o tipo para os campos corretos</p>
                  </div>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white transition active:scale-90 mt-0.5"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 space-y-3">
                  {TYPES.map(t => (
                    <button key={t.key} onClick={() => selectType(t.key)}
                      className="w-full flex items-center gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] text-left group"
                      style={{ backgroundColor: t.color + '0D', borderColor: t.color + '40' }}>
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                        style={{ backgroundColor: t.color + '20' }}>
                        {t.emoji}
                      </div>
                      <div className="flex-1">
                        <p className="font-extrabold text-base" style={{ color: t.color }}>{t.label}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{t.desc}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-600 group-hover:translate-x-1 transition-transform" />
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Step 1 — Formulário */}
            {formStep === 1 && (
              <>
                <div className="p-5 border-b border-gray-800 flex items-center gap-3 sticky top-0 bg-[#1e1e1e] z-10">
                  <button onClick={() => setFormStep(0)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition active:scale-90">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="flex-1">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      {getTypeCfg(form.type).emoji} Novo {getTypeCfg(form.type).label}
                    </h2>
                  </div>
                  <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6">
                  {renderFormFields(form, setForm)}
                  <div className="mt-5 space-y-3">
                    <button onClick={handleCreate} disabled={saving || !form.title}
                      className="w-full py-3 rounded-xl font-bold text-base text-white transition-all disabled:opacity-50 active:scale-[0.98] hover:brightness-110"
                      style={{ backgroundColor: getTypeCfg(form.type).color }}>
                      {saving ? 'Criando... ⚡' : `Criar ${getTypeCfg(form.type).label} ⚡`}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Modal Editar ── */}
      {editingProject && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setEditingProject(null)}>
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-gray-800 flex justify-between items-center sticky top-0 bg-[#1e1e1e] z-10">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Pencil className="w-4 h-4 text-ohmega-green" />
                Editar {getTypeCfg(editForm.type).emoji} {getTypeCfg(editForm.type).label}
              </h2>
              <button onClick={() => setEditingProject(null)} className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              {renderFormFields(editForm, setEditForm)}
              <button onClick={handleEdit} disabled={savingEdit || !editForm.title}
                className="w-full mt-5 py-3 rounded-xl font-bold text-base text-white transition-all disabled:opacity-50 active:scale-[0.98] hover:brightness-110"
                style={{ backgroundColor: getTypeCfg(editForm.type).color }}>
                {savingEdit ? 'Salvando...' : 'Salvar Alterações ⚡'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      {selectedShowcase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedShowcase(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="showcase-modal-title"
            className="w-full max-w-xl rounded-card border border-night-line bg-night-2 p-6 text-soft shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-night-line pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-ohmega-green">
                  Ficha Institucional do Projeto
                </span>
                <h2 id="showcase-modal-title" className="mt-1 text-xl font-extrabold text-soft">
                  {selectedShowcase.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Fechar ficha"
                onClick={() => setSelectedShowcase(null)}
                className="rounded-control p-1.5 text-night-mute transition hover:bg-night hover:text-soft"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-night-mute">
              <p>{selectedShowcase.technical_summary}</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-control border border-night-line bg-night p-3">
                  <p className="text-base font-extrabold text-soft">
                    {selectedShowcase.completed_hours}/{selectedShowcase.estimated_hours ?? 0}h
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-night-dim">
                    Horas agregadas
                  </p>
                </div>
                <div className="rounded-control border border-night-line bg-night p-3">
                  <p className="text-base font-extrabold text-soft">
                    {selectedShowcase.task_counts.done}/{selectedShowcase.task_counts.total}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-night-dim">
                    Entregas
                  </p>
                </div>
                <div className="rounded-control border border-night-line bg-night p-3">
                  <p className="text-base font-extrabold text-soft">{selectedShowcase.member_count}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-night-dim">
                    Integrantes
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-soft">
                  Principais entregas e frentes técnicas
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-night-mute">
                  {selectedShowcase.deliverables.map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-night-line pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedShowcase(null);
                  nav('/agendamento');
                }}
                className="btn-primary text-xs"
              >
                Agendar Laboratório
              </button>
              <button
                type="button"
                onClick={() => setSelectedShowcase(null)}
                className="btn-secondary text-xs"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={!!confirmDel}
        title="Apagar Registro"
        message="Isso apaga o projeto, tarefas, comentários e arquivos. Não dá pra desfazer!"
        confirmLabel="Apagar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </>
  );
}

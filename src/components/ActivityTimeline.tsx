import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  Plus, X, Send, Clock, Calendar, Tag, Image as ImageIcon,
  Pin, PinOff, Trash2, Edit2, ChevronDown, ChevronUp,
  FileText, Wrench, FlaskConical, Users2, Lightbulb, Cpu,
  Loader2, Camera,
} from 'lucide-react';

// ── Tipos de atividade com ícones e cores ────────────────────────────────────
const ACTIVITY_TYPES = [
  { key: 'reuniao',   label: 'Reunião',    icon: Users2,      color: '#3B82F6', bg: 'bg-blue-500/10 border-blue-500/30' },
  { key: 'montagem',  label: 'Montagem',   icon: Wrench,      color: '#F59E0B', bg: 'bg-yellow-500/10 border-yellow-500/30' },
  { key: 'pesquisa',  label: 'Pesquisa',   icon: FlaskConical, color: '#8B5CF6', bg: 'bg-purple-500/10 border-purple-500/30' },
  { key: 'teste',     label: 'Teste',      icon: Cpu,         color: '#EF4444', bg: 'bg-red-500/10 border-red-500/30' },
  { key: 'decisao',   label: 'Decisão',    icon: Lightbulb,   color: '#10B981', bg: 'bg-green-500/10 border-green-500/30' },
  { key: 'firmware',  label: 'Firmware',   icon: Cpu,         color: '#06B6D4', bg: 'bg-cyan-500/10 border-cyan-500/30' },
  { key: 'geral',     label: 'Geral',      icon: FileText,    color: '#6B7280', bg: 'bg-gray-500/10 border-gray-500/30' },
] as const;

export interface ProjectActivity {
  id: string;
  project_id: string;
  user_id: string;
  user_name: string | null;
  participant_users: any[];
  title: string;
  content: string | null;
  activity_type: string;
  hours_spent: number;
  activity_date: string;
  photos: string[];
  tags: string[];
  pinned: boolean;
  created_at: string;
  updated_at: string | null;
}

interface Props {
  projectId: string;
  userId: string;
  userName: string;
  canManage: boolean;
  allUsers: { id: string; name: string; avatar_url: string | null }[];
  members: any[];
  addToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function ActivityTimeline({ projectId, userId, userName, canManage, allUsers, members, addToast }: Props) {
  const [activities, setActivities] = useState<ProjectActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('todos');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const emptyForm = {
    title: '',
    content: '',
    activity_type: 'geral',
    hours_spent: '',
    activity_date: new Date().toISOString().split('T')[0],
    tags: '',
    participant_users: [] as any[],
    photoFiles: [] as File[],
    photoPreview: [] as string[],
  };
  const [form, setForm] = useState(emptyForm);

  // ── Carregar atividades ───────────────────────────────────────────────────
  useEffect(() => {
    loadActivities();
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadActivities() {
    setLoading(true);
    const { data } = await supabase
      .from('project_activities')
      .select('*')
      .eq('project_id', projectId)
      .order('activity_date', { ascending: false })
      .order('created_at', { ascending: false });
    setActivities(data ?? []);
    setLoading(false);
  }

  // ── Upload de fotos para Storage ──────────────────────────────────────────
  async function uploadPhotos(files: File[]): Promise<string[]> {
    const urls: string[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `activities/${projectId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('project-files').upload(path, file, { upsert: false });
      if (!error) {
        const { data: urlData } = supabase.storage.from('project-files').getPublicUrl(path);
        if (urlData?.publicUrl) urls.push(urlData.publicUrl);
      }
    }
    return urls;
  }

  // ── Salvar atividade ──────────────────────────────────────────────────────
  async function handleSave() {
    if (!form.title.trim()) { addToast('Título é obrigatório', 'warning'); return; }
    setSaving(true);

    let photoUrls: string[] = [];
    if (form.photoFiles.length > 0) {
      setUploadingPhotos(true);
      photoUrls = await uploadPhotos(form.photoFiles);
      setUploadingPhotos(false);
    }

    const payload = {
      project_id: projectId,
      user_id: userId,
      user_name: userName,
      participant_users: form.participant_users || [],
      title: form.title.trim(),
      content: form.content.trim() || null,
      activity_type: form.activity_type,
      hours_spent: parseFloat(form.hours_spent) || 0,
      activity_date: form.activity_date,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      photos: photoUrls,
    };

    try {
      if (editingId) {
        const { error } = await supabase.from('project_activities').update({
          ...payload, updated_at: new Date().toISOString(),
        }).eq('id', editingId);
        if (error) throw error;
        addToast('Atividade atualizada! ⚡');
      } else {
        const { error } = await supabase.from('project_activities').insert(payload);
        if (error) throw error;

        // Criar log de horas automático
        if (parseFloat(form.hours_spent) > 0) {
          await supabase.from('hour_logs').insert({
            user_id: userId,
            user_name: userName,
            project_id: projectId,
            hours: parseFloat(form.hours_spent),
            description: `Atividade: ${form.title.trim()}`,
            log_date: form.activity_date,
            source: 'activity',
            auto_estimated: false,
          });
        }
        addToast('Atividade registrada! 📝');
      }

      setForm(emptyForm);
      setShowForm(false);
      setEditingId(null);
      loadActivities();
    } catch (e: any) {
      addToast('Erro: ' + e.message, 'error');
    }
    setSaving(false);
  }

  // ── Fixar/desfixar atividade ──────────────────────────────────────────────
  async function togglePin(id: string, pinned: boolean) {
    await supabase.from('project_activities').update({ pinned: !pinned }).eq('id', id);
    loadActivities();
  }

  // ── Deletar atividade ─────────────────────────────────────────────────────
  async function deleteActivity(id: string) {
    await supabase.from('project_activities').delete().eq('id', id);
    addToast('Atividade removida', 'warning');
    loadActivities();
  }

  // ── Editar atividade ──────────────────────────────────────────────────────
  function startEdit(act: ProjectActivity) {
    setForm({
      title: act.title,
      content: act.content || '',
      activity_type: act.activity_type,
      hours_spent: act.hours_spent?.toString() || '',
      activity_date: act.activity_date,
      participant_users: Array.isArray(act.participant_users) ? act.participant_users : [],
      tags: act.tags?.join(', ') || '',
      photoFiles: [],
      photoPreview: act.photos || [],
    });
    setEditingId(act.id);
    setShowForm(true);
  }

  // ── Adicionar fotos no form ───────────────────────────────────────────────
  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setForm(prev => ({
      ...prev,
      photoFiles: [...prev.photoFiles, ...files],
      photoPreview: [...prev.photoPreview, ...files.map(f => URL.createObjectURL(f))],
    }));
  }

  // ── Filtrar atividades ────────────────────────────────────────────────────
  const filtered = activities
    .filter(a => filterType === 'todos' || a.activity_type === filterType)
    .sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0;
    });

  // Agrupar por data
  const grouped: Record<string, ProjectActivity[]> = {};
  filtered.forEach(a => {
    const key = a.activity_date;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(a);
  });

  const totalHours = activities.reduce((sum, a) => sum + (a.hours_spent || 0), 0);

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="animate-fade-in-up space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="font-bold text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-ohmega-green" />
            Diário de Atividades ({activities.length})
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {totalHours}h registradas · <span className="text-yellow-400">⚡ Estimativa automática</span>
          </p>
        </div>
        <div className="flex gap-2">
          {canManage && (
            <button
              onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}
              className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm"
            >
              <Plus className="w-4 h-4" /> Nova Atividade
            </button>
          )}
        </div>
      </div>

      {/* Filtros rápidos */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <button
          onClick={() => setFilterType('todos')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${filterType === 'todos' ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Todos
        </button>
        {ACTIVITY_TYPES.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setFilterType(t.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${filterType === t.key ? `border ${t.bg} text-white` : 'text-gray-500 hover:text-gray-300'}`}
            >
              <Icon className="w-3 h-3" style={{ color: t.color }} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ── Modal/Form de nova atividade ── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">
                {editingId ? '✏️ Editar Atividade' : '📝 Nova Atividade'}
              </h3>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-gray-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Título */}
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">Título *</label>
              <input
                value={form.title}
                onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                placeholder="Ex: Reunião de alinhamento, Teste do servo motor..."
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
              />
            </div>

            {/* Equipe / Participantes */}
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">Participantes (Equipe Envolvida)</label>
              <div className="flex flex-wrap gap-2">
                {members.map(m => {
                  const u = allUsers.find(x => x.id === m.user_id);
                  if (!u) return null;
                  const isSelected = form.participant_users?.some((pu: any) => pu.id === u.id);
                  return (
                    <button key={u.id} type="button"
                      onClick={() => {
                        let newArr = form.participant_users || [];
                        if (isSelected) newArr = newArr.filter((pu: any) => pu.id !== u.id);
                        else newArr = [...newArr, { id: u.id, name: u.name }];
                        setForm({ ...form, participant_users: newArr });
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${isSelected ? 'bg-ohmega-green/20 border-ohmega-green text-ohmega-green' : 'border-gray-800 text-gray-400 hover:border-gray-500'}`}>
                      {u.name.split(' ')[0]}
                    </button>
                  )
                })}
                <button type="button"
                  onClick={() => {
                    const all = members.map(m => {
                      const u = allUsers.find(x => x.id === m.user_id);
                      return u ? { id: u.id, name: u.name } : null;
                    }).filter(Boolean);
                    setForm({ ...form, participant_users: all });
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all border border-purple-500/30 text-purple-400 hover:bg-purple-500/10">
                  Equipe Toda
                </button>
              </div>
            </div>

            {/* Tipo + Data + Horas */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-gray-400 font-bold block mb-1">Tipo</label>
                <select
                  value={form.activity_type}
                  onChange={e => setForm(p => ({ ...p, activity_type: e.target.value }))}
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
                >
                  {ACTIVITY_TYPES.map(t => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 font-bold block mb-1">
                  <Calendar className="w-3 h-3 inline mr-1" />Data
                </label>
                <input
                  type="date"
                  value={form.activity_date}
                  onChange={e => setForm(p => ({ ...p, activity_date: e.target.value }))}
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 font-bold block mb-1">
                  <Clock className="w-3 h-3 inline mr-1" />Horas
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={form.hours_spent}
                  onChange={e => setForm(p => ({ ...p, hours_spent: e.target.value }))}
                  placeholder="0"
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
                />
              </div>
            </div>

            {/* Descrição */}
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">Descrição (Markdown)</label>
              <textarea
                value={form.content}
                onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
                placeholder="O que foi feito? Decisões tomadas? Problemas encontrados?..."
                rows={5}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm focus:border-ohmega-green outline-none transition resize-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">
                <Tag className="w-3 h-3 inline mr-1" />Tags (separadas por vírgula)
              </label>
              <input
                value={form.tags}
                onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
                placeholder="ESP32, servo, calibração..."
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
              />
            </div>

            {/* Fotos */}
            <div>
              <label className="text-xs text-gray-400 font-bold block mb-1">
                <Camera className="w-3 h-3 inline mr-1" />Fotos
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {form.photoPreview.map((url, i) => (
                  <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-700 group">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => {
                        setForm(p => ({
                          ...p,
                          photoFiles: p.photoFiles.filter((_, idx) => idx !== i),
                          photoPreview: p.photoPreview.filter((_, idx) => idx !== i),
                        }));
                      }}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition"
                    >
                      <X className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-700 hover:border-ohmega-green flex items-center justify-center transition text-gray-500 hover:text-ohmega-green"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoSelect} />
              </div>
            </div>

            {/* Submit */}
            <button
              onClick={handleSave}
              disabled={saving || !form.title.trim()}
              className="w-full flex items-center justify-center gap-2 bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-95"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {uploadingPhotos ? 'Enviando fotos...' : 'Salvando...'}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {editingId ? 'Atualizar' : 'Registrar Atividade'}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Timeline ── */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-ohmega-green" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">Nenhuma atividade registrada ainda.</p>
          <p className="text-xs mt-1">Clique em "Nova Atividade" para começar o diário do projeto.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([date, acts]) => (
            <div key={date}>
              {/* Header da data */}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-2 rounded-full bg-ohmega-green flex-shrink-0" />
                <span className="text-xs font-bold text-gray-400">
                  {new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
                <div className="flex-1 h-px bg-gray-800" />
                <span className="text-xs text-gray-600">{acts.reduce((s, a) => s + (a.hours_spent || 0), 0)}h neste dia</span>
              </div>

              {/* Cards */}
              <div className="space-y-3 ml-4 border-l-2 border-gray-800 pl-4">
                {acts.map(act => {
                  const typeInfo = ACTIVITY_TYPES.find(t => t.key === act.activity_type) || ACTIVITY_TYPES[ACTIVITY_TYPES.length - 1];
                  const Icon = typeInfo.icon;
                  const isExpanded = expandedId === act.id;
                  const author = allUsers.find(u => u.id === act.user_id);

                  return (
                    <div
                      key={act.id}
                      className={`bg-[#161616] border rounded-xl overflow-hidden transition-all hover:border-gray-700 ${act.pinned ? 'border-ohmega-green/30 ring-1 ring-ohmega-green/10' : 'border-gray-800'}`}
                    >
                      {/* Header do card */}
                      <div
                        className="flex items-start gap-3 p-4 cursor-pointer"
                        onClick={() => setExpandedId(isExpanded ? null : act.id)}
                      >
                        {/* Ícone do tipo */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${typeInfo.bg}`}>
                          <Icon className="w-4 h-4" style={{ color: typeInfo.color }} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {act.pinned && <Pin className="w-3 h-3 text-ohmega-green flex-shrink-0" />}
                            <span className="font-bold text-sm text-white truncate">{act.title}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-500">
                            {/* Avatar + nome (Múltiplos ou único) */}
                            {Array.isArray(act.participant_users) && act.participant_users.length > 0 ? (
                              <div className="flex items-center gap-1">
                                <div className="flex -space-x-1.5">
                                  {act.participant_users.map((pu: any, idx: number) => {
                                    const puFull = allUsers.find(x => x.id === pu.id);
                                    return (
                                      <span key={pu.id + idx} title={pu.name} className="w-4 h-4 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[7px] font-bold text-ohmega-dark flex-shrink-0 overflow-hidden border border-[#161616]">
                                        {puFull?.avatar_url
                                          ? <img src={puFull.avatar_url} alt={pu.name} className="w-full h-full object-cover rounded-full" />
                                          : pu.name.charAt(0).toUpperCase()}
                                      </span>
                                    );
                                  })}
                                </div>
                                <span className="font-semibold truncate max-w-[120px]">{act.participant_users.map((pu: any) => pu.name.split(' ')[0]).join(', ')}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[7px] font-bold text-ohmega-dark overflow-hidden flex-shrink-0 border border-[#161616]">
                                  {author?.avatar_url
                                    ? <img src={author.avatar_url} alt="" className="w-full h-full object-cover" />
                                    : (author?.name?.charAt(0) || act.user_name?.charAt(0) || '?').toUpperCase()
                                  }
                                </div>
                                <span className="font-semibold">{author?.name?.split(' ')[0] ?? act.user_name?.split(' ')[0] ?? 'Usuário'}</span>
                              </div>
                            )}
                            {/* Tipo */}
                            <span style={{ color: typeInfo.color }}>{typeInfo.label}</span>
                            {/* Horas */}
                            {act.hours_spent > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Clock className="w-3 h-3" />{act.hours_spent}h
                              </span>
                            )}
                            {/* Fotos */}
                            {act.photos?.length > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Camera className="w-3 h-3" />{act.photos.length}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Expand */}
                        {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                      </div>

                      {/* Conteúdo expandido */}
                      {isExpanded && (
                        <div className="border-t border-gray-800 p-4 space-y-3">
                          {/* Conteúdo de texto */}
                          {act.content && (
                            <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                              {act.content}
                            </div>
                          )}

                          {/* Fotos */}
                          {act.photos?.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {act.photos.map((url, i) => (
                                <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                                   className="block w-24 h-24 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-gray-700 hover:border-ohmega-green transition">
                                  <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                                </a>
                              ))}
                            </div>
                          )}

                          {/* Tags */}
                          {act.tags?.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {act.tags.map(tag => (
                                <span key={tag} className="text-[10px] bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Ações */}
                          {canManage && (
                            <div className="flex gap-2 pt-2 border-t border-gray-800/50">
                              <button onClick={() => togglePin(act.id, act.pinned)} className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-ohmega-green transition">
                                {act.pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                                {act.pinned ? 'Desfixar' : 'Fixar'}
                              </button>
                              <button onClick={() => startEdit(act)} className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-blue-400 transition">
                                <Edit2 className="w-3 h-3" /> Editar
                              </button>
                              <button onClick={() => deleteActivity(act.id)} className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-red-400 transition ml-auto">
                                <Trash2 className="w-3 h-3" /> Remover
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

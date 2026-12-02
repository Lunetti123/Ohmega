import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import { logAudit } from '../lib/audit';
import { exportToCSV } from '../lib/csv';
import { isApproved } from '../lib/permissions';
import { getErrorMessage } from '../lib/funMessages';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import AlmoxarifadoImportModal from '../components/AlmoxarifadoImportModal';
import { Archive, Plus, Search, X, Trash2, Edit2, MapPin, Hash, AlertTriangle, Download, FileText, Menu, FileSpreadsheet, Hand, HandHeart, Loader2, UploadCloud } from 'lucide-react';
import { inventarioSchema, getFirstZodError } from '../lib/schemas';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const STATES = [
  { key: 'disponivel',  label: 'Disponível',  color: 'text-green-400',  bg: 'bg-green-500/10',  border: 'border-green-500/25' },
  { key: 'em_uso',      label: 'Em Uso',      color: 'text-blue-400',   bg: 'bg-blue-500/10',   border: 'border-blue-500/25' },
  { key: 'danificado',  label: 'Danificado',  color: 'text-red-400',    bg: 'bg-red-500/10',    border: 'border-red-500/25' },
  { key: 'descartado',  label: 'Descartado',  color: 'text-gray-500',   bg: 'bg-gray-500/10',   border: 'border-gray-500/25' },
];

function getStateCfg(state: string) {
  return STATES.find(s => s.key === state) ?? STATES[0];
}

const EMPTY = { name: '', description: '', quantity: 1, location: '', state: 'disponivel', photo_url: '', uploading: false };

export default function Almoxarifado() {
  const nav = useNavigate();
  useDocumentTitle('Almoxarifado');
  const { toasts, addToast, removeToast } = useToast();

  const [profile, setProfile]   = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sidebar, setSidebar]   = useState(() => window.innerWidth >= 768);
  const [items, setItems]       = useState<any[]>([]);
  const [search, setSearch]     = useState('');
  const [filterState, setFilterState] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editItem, setEditItem]   = useState<any>(null);
  const [form, setForm]           = useState({ ...EMPTY });
  const [saving, setSaving]       = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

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
      .from('inventory_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (err) {
      console.warn('Tabela inventory_items não encontrada. Crie-a no Supabase.');
      setItems([]);
    } else {
      setItems(data ?? []);
    }
    setLoading(false);
  }, [nav]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const canManage = isApproved(profile?.role);

  const handleSave = async () => {
    const validationError = getFirstZodError(inventarioSchema, form);
    if (validationError) { addToast(validationError, 'error'); return; }
    setSaving(true);
    try {
      if (editItem) {
        // Optimistic update: reflete na UI antes da resposta do servidor
        const updated = { ...editItem, name: form.name, description: form.description || null, quantity: form.quantity, location: form.location || null, state: form.state, photo_url: form.photo_url || null, updated_at: new Date().toISOString() };
        setItems(prev => prev.map(i => i.id === editItem.id ? updated : i));
        setShowModal(false); setEditItem(null); setForm({ ...EMPTY });
        const { error } = await supabase.from('inventory_items').update({
          name: form.name, description: form.description || null,
          quantity: form.quantity, location: form.location || null,
          state: form.state, photo_url: form.photo_url || null, updated_at: new Date().toISOString(),
        }).eq('id', editItem.id);
        if (error) throw error;
        await logAudit('Editou item', 'Item: ' + form.name, 'inventory', editItem.id);
        addToast('Circuito atualizado! ✏️');
      } else {
        const { data, error } = await supabase.from('inventory_items').insert({
          name: form.name, description: form.description || null,
          quantity: form.quantity, location: form.location || null,
          state: form.state, photo_url: form.photo_url || null, created_by: profile.id,
        }).select().single();
        if (error) throw error;
        if (data) setItems(prev => [data, ...prev]);
        await logAudit('Adicionou item', 'Item: ' + form.name, 'inventory', data?.id);
        addToast('Peça catalogada no circuito! 📦');
        setShowModal(false); setForm({ ...EMPTY });
      }
    } catch (e: any) {
      addToast(getErrorMessage(e.message), 'error');
      fetchAll(); // revert em caso de erro
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    // Optimistic: remove da UI imediatamente
    const removed = items.find(i => i.id === confirmDel);
    setItems(prev => prev.filter(i => i.id !== confirmDel));
    setConfirmDel(null);
    const { error } = await supabase.from('inventory_items').delete().eq('id', confirmDel);
    if (error) {
      // Revert se falhou
      if (removed) setItems(prev => [removed, ...prev]);
      addToast('Erro ao remover item.', 'error');
      return;
    }
    await logAudit('Removeu item', removed ? 'Item: ' + removed.name : 'ID: ' + confirmDel, 'inventory', confirmDel);
    addToast('Item removido.', 'warning');
  };

  const handleLoan = async (item: any, action: 'emprestar' | 'devolver') => {
    try {
      const newState = action === 'emprestar' ? 'em_uso' : 'disponivel';
      const newBorrowedBy = action === 'emprestar' ? profile.id : null;
      
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, state: newState, borrowed_by: newBorrowedBy } : i));
      
      const { error } = await supabase.from('inventory_items').update({
        state: newState, borrowed_by: newBorrowedBy, borrowed_at: action === 'emprestar' ? new Date().toISOString() : null
      }).eq('id', item.id);
      
      if (error) throw error;
      
      await supabase.from('inventory_loans').insert({
        item_id: item.id, user_id: profile.id, user_name: profile.name, action: action === 'emprestar' ? 'emprestimo' : 'devolucao'
      });
      
      addToast(action === 'emprestar' ? 'Item emprestado para você! ✋' : 'Item devolvido ao almoxarifado! 🙌');
    } catch (e: any) {
      addToast('Erro ao registrar empréstimo: ' + e.message, 'error');
      fetchAll();
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm(f => ({ ...f, uploading: true }));
    try {
      const ext = file.name.split('.').pop();
      const path = `inventory/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('project-files').upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from('project-files').getPublicUrl(path);
      setForm(f => ({ ...f, photo_url: data.publicUrl }));
    } catch (err: any) {
      addToast('Erro ao fazer upload da foto: ' + err.message, 'error');
    } finally {
      setForm(f => ({ ...f, uploading: false }));
    }
  };

  const exportCSV = () => {
    const headers = ['Nome', 'Descrição', 'Quantidade', 'Estado', 'Localização', 'Data de Cadastro'];
    const rows = items.map(i => [
      i.name ?? '',
      i.description ?? '',
      i.quantity ?? 0,
      getStateCfg(i.state).label,
      i.location ?? '',
      new Date(i.created_at).toLocaleDateString('pt-BR'),
    ]);
    exportToCSV(`inventario-ohmega-${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    addToast('Inventário exportado! 📊');
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Inventário — Ohmega', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')}  |  Total: ${items.length} itens`, 14, 26);
    autoTable(doc, {
      startY: 32,
      head: [['Nome', 'Qtd.', 'Estado', 'Localização', 'Descrição']],
      body: items.map(i => [
        i.name ?? '',
        String(i.quantity ?? 0),
        getStateCfg(i.state).label,
        i.location ?? '—',
        i.description ?? '—',
      ]),
      headStyles: { fillColor: [0, 100, 60] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      styles: { fontSize: 9 },
    });
    doc.save(`inventario-ohmega-${new Date().toISOString().split('T')[0]}.pdf`);
    addToast('PDF exportado! 📄');
  };

  const lowStockItems = items.filter(i => i.state === 'disponivel' && i.quantity <= 2 && i.quantity > 0);

  const openEdit = (item: any) => {
    setForm({ name: item.name, description: item.description ?? '', quantity: item.quantity, location: item.location ?? '', state: item.state, photo_url: item.photo_url || '', uploading: false });
    setEditItem(item);
    setShowModal(true);
  };

  const filtered = items.filter(it => {
    const matchSearch = !search || it.name?.toLowerCase().includes(search.toLowerCase()) || it.description?.toLowerCase().includes(search.toLowerCase()) || it.location?.toLowerCase().includes(search.toLowerCase());
    const matchState  = filterState === 'all' || it.state === filterState;
    return matchSearch && matchState;
  });

  const stats = STATES.map(s => ({ ...s, count: items.filter(i => i.state === s.key).length }));

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Verificando o estoque de elétrons...</p>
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
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="almoxarifado" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-5xl mx-auto p-4 md:p-8">
          {/* Header */}
          <div className="flex justify-between items-start md:items-end mb-6 md:mb-8 animate-fade-in-up flex-wrap gap-4">
            <div className="flex items-start gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition mt-0.5">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
                  <Archive className="w-6 h-6 md:w-8 md:h-8 text-ohmega-green flex-shrink-0" />Almoxarifado
                </h1>
                <p className="text-gray-400 mt-1 text-sm">Peças, ferramentas e materiais do lab. Controle o que tem e onde tá. 🔧</p>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={exportCSV} aria-label="Exportar CSV"
                className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95">
                <Download className="w-4 h-4" />Exportar CSV
              </button>
              <button onClick={exportPDF} aria-label="Exportar PDF"
                className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95">
                <FileText className="w-4 h-4" />Exportar PDF
              </button>
              {canManage && (
                <>
                  <button onClick={() => setShowImportModal(true)} aria-label="Importar Planilha"
                    className="flex items-center gap-2 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 text-white px-4 py-2.5 rounded-xl font-bold hover:border-purple-400/50 transition-all text-sm active:scale-95">
                    <FileSpreadsheet className="w-4 h-4 text-ohmega-green" />Importar Planilha
                  </button>
                  <button onClick={() => { setEditItem(null); setForm({ ...EMPTY }); setShowModal(true); }} aria-label="Adicionar Item"
                    className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 transition-all text-sm shadow-xl hover:shadow-ohmega-green/20 active:scale-[0.98]">
                    <Plus className="w-4 h-4" />Adicionar Item
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8 animate-fade-in-up">
            {stats.map(s => (
              <div key={s.key} onClick={() => setFilterState(filterState === s.key ? 'all' : s.key)}
                className={`${s.bg} border ${s.border} rounded-2xl p-4 text-center cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all ${filterState === s.key ? 'ring-2 ring-offset-1 ring-offset-[#121212]' : ''}`}
              >
                <p className={`text-2xl font-extrabold ${s.color}`}>{s.count}</p>
                <p className="text-xs text-gray-400 font-bold uppercase mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Alerta estoque baixo */}
          {lowStockItems.length > 0 && (
            <div className="bg-yellow-500/5 border border-yellow-500/25 rounded-2xl p-4 mb-6 animate-fade-in-up">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                <h4 className="font-bold text-yellow-400 text-sm">Estoque baixo ({lowStockItems.length} {lowStockItems.length === 1 ? 'item' : 'itens'})</h4>
              </div>
              <div className="flex gap-2 flex-wrap">
                {lowStockItems.map(item => (
                  <span key={item.id} className="text-xs bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 px-2.5 py-1 rounded-lg font-bold">
                    {item.name} ({item.quantity} restante{item.quantity !== 1 ? 's' : ''})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Busca */}
          <div className="flex gap-4 mb-6 animate-fade-in-up flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por nome, descrição ou localização..."
                className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-3 text-sm focus:border-ohmega-green outline-none transition"
              />
            </div>
          </div>

          {/* Grid de itens */}
          {filtered.length === 0 && (
            <div className="text-center py-20 animate-fade-in-up">
              <Archive className="w-16 h-16 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-500 text-lg font-bold">Almoxarifado vazio</p>
              <p className="text-gray-600 text-sm mt-1">{canManage ? 'Adicione o primeiro item clicando em "Adicionar Item".' : 'Nenhum item cadastrado ainda.'}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item, idx) => {
              const state = getStateCfg(item.state);
              const qtyColor = item.quantity === 0 ? 'text-red-400' : item.quantity <= 2 ? 'text-yellow-400' : 'text-ohmega-green';
              return (
                <div
                  key={item.id}
                  className={`bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl hover:border-gray-700 transition-all hover:scale-[1.01] animate-fade-in-up flex flex-col gap-3`}
                  style={{ animationDelay: `${idx * 0.04}s` }}
                >
                  <div className="flex gap-4 items-start">
                    {item.photo_url && (
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-800 flex-shrink-0 bg-black">
                        <img src={item.photo_url} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div className="flex justify-between items-start">
                        <h3 className="font-extrabold text-base text-white truncate mr-2">{item.name}</h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${state.bg} border ${state.border} ${state.color}`}>{state.label}</span>
                      </div>
                      {item.description && <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{item.description}</p>}
                    </div>
                  </div>

                  <div className="flex gap-4 text-xs text-gray-500 flex-wrap">
                    <span className={`flex items-center gap-1 font-bold ${qtyColor}`}>
                      <Hash className="w-3 h-3" />Qtd: {item.quantity}
                      {item.quantity === 0 && <AlertTriangle className="w-3 h-3 text-red-400 ml-0.5" />}
                    </span>
                    {item.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{item.location}</span>}
                  </div>

                  {canManage && (
                    <div className="flex gap-2 mt-2 pt-3 border-t border-gray-800">
                      {item.state === 'disponivel' && item.quantity > 0 && (
                        <button onClick={() => handleLoan(item, 'emprestar')} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/25 text-xs font-bold hover:bg-purple-500/20 transition-all active:scale-95">
                          <Hand className="w-4 h-4" />Pegar
                        </button>
                      )}
                      {item.state === 'em_uso' && item.borrowed_by === profile.id && (
                        <button onClick={() => handleLoan(item, 'devolver')} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-green-500/10 text-green-400 border border-green-500/25 text-xs font-bold hover:bg-green-500/20 transition-all active:scale-95">
                          <HandHeart className="w-4 h-4" />Devolver
                        </button>
                      )}
                      
                      <button onClick={() => openEdit(item)} className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/25 text-xs font-bold hover:bg-blue-500/20 transition-all active:scale-95">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => setConfirmDel(item.id)} className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-red-500/10 text-red-400 border border-red-500/25 text-xs font-bold hover:bg-red-500/20 transition-all active:scale-95">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Modal criar/editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => { setShowModal(false); setEditItem(null); }} role="dialog" aria-modal="true" aria-labelledby="almoxarifado-modal-title">
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 id="almoxarifado-modal-title" className="text-xl font-bold">{editItem ? '✏️ Editar Item' : '📦 Novo Item'}</h2>
              <button onClick={() => { setShowModal(false); setEditItem(null); }} aria-label="Fechar" className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" aria-hidden="true" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              <div className="flex gap-4 max-w-full">
                {form.photo_url && (
                  <div className="w-16 h-16 rounded-xl flex-shrink-0 bg-black overflow-hidden border border-gray-700 relative group">
                    <img src={form.photo_url} alt="Item" className="w-full h-full object-cover" />
                    <button onClick={() => setForm(f => ({ ...f, photo_url: '' }))} className="absolute inset-0 bg-red-500/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"><Trash2 className="w-4 h-4 text-white" /></button>
                  </div>
                )}
                <label className="flex-1 border-2 border-dashed border-gray-700 rounded-xl bg-[#121212] hover:border-ohmega-green/50 hover:bg-[#1a1a1a] transition cursor-pointer flex flex-col items-center justify-center py-4 relative">
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" disabled={form.uploading} />
                  {form.uploading ? <Loader2 className="w-5 h-5 text-ohmega-green animate-spin" /> : <UploadCloud className="w-5 h-5 text-gray-500" />}
                  <span className="text-[10px] text-gray-400 font-bold uppercase mt-1">
                    {form.uploading ? 'Carregando' : form.photo_url ? 'Trocar Foto' : 'Adicionar Foto'}
                  </span>
                </label>
              </div>

              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nome do item *" className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-sm" />
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descrição (opcional)" rows={2} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none text-sm" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Quantidade</label>
                  <input type="number" min={0} value={form.quantity} onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-white" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Localização</label>
                  <input type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Ex: Gaveta 3" className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Estado</label>
                <div className="grid grid-cols-2 gap-2">
                  {STATES.map(s => (
                    <button key={s.key} type="button" onClick={() => setForm({ ...form, state: s.key })}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.state === s.key ? `${s.color} ${s.bg} ${s.border}` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={handleSave} disabled={saving || !form.name || form.uploading} className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]">
                {saving ? 'Salvando...' : editItem ? 'Salvar Alterações ✏️' : 'Adicionar Item 📦'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showImportModal && <AlmoxarifadoImportModal onClose={() => setShowImportModal(false)} onImported={fetchAll} addToast={addToast} />}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!confirmDel}
        title="Remover Item"
        message="O item será removido permanentemente do almoxarifado. Confirma?"
        confirmLabel="Remover"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}

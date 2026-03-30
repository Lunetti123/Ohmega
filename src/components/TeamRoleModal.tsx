import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { X, Plus, Briefcase, Trash2 } from 'lucide-react';

const ROLE_COLORS = [
  '#00FFA3','#3B82F6','#8B5CF6','#F59E0B','#EF4444',
  '#EC4899','#14B8A6','#F97316','#06B6D4',
];

interface TeamRoleModalProps {
  open: boolean;
  onClose: () => void;
  roles: any[];
  onSelect?: (role: { name: string; description: string }) => void;
  canCreate: boolean;
  profile: any;
  onRolesChanged: () => void;
}

export default function TeamRoleModal({
  open, onClose, roles, onSelect, canCreate, profile, onRolesChanged,
}: TeamRoleModalProps) {
  const [form, setForm] = useState({ name: '', description: '', color: '#00FFA3' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  if (!open) return null;

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    setError('');
    try {
      const { error: err } = await supabase.from('team_roles').insert({
        name: form.name.trim(),
        description: form.description.trim() || null,
        color: form.color,
        created_by: profile?.id,
        created_by_name: profile?.name,
      });
      if (err) throw err;
      setForm({ name: '', description: '', color: '#00FFA3' });
      setShowForm(false);
      onRolesChanged();
    } catch (e: any) {
      setError(e.message ?? 'Erro ao criar cargo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (roleId: string) => {
    await supabase.from('team_roles').delete().eq('id', roleId);
    onRolesChanged();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[210] p-4" onClick={onClose}>
      <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-5 border-b border-gray-800 flex justify-between items-center flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-ohmega-green" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Cargos de Equipe</h2>
              <p className="text-[10px] text-gray-500">{roles.length} cargo{roles.length !== 1 ? 's' : ''} cadastrado{roles.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-gray-400 hover:text-white transition active:scale-90">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Lista de cargos */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {roles.length === 0 && !showForm && (
            <div className="text-center py-8 text-gray-600">
              <Briefcase className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-bold">Nenhum cargo cadastrado ainda.</p>
              {canCreate && <p className="text-xs mt-1">Clique em "Criar cargo" para adicionar.</p>}
            </div>
          )}

          {roles.map(role => (
            <div key={role.id}
              onClick={() => onSelect && onSelect({ name: role.name, description: role.description ?? '' })}
              className={`flex items-center gap-3 p-3 rounded-xl border border-gray-800 bg-[#161616] transition-all ${onSelect ? 'cursor-pointer hover:border-gray-600 hover:bg-[#1a1a1a] active:scale-[0.99]' : ''} group`}>
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: role.color }} />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-white">{role.name}</p>
                {role.description && <p className="text-[11px] text-gray-500 mt-0.5 truncate">{role.description}</p>}
              </div>
              {onSelect && (
                <span className="text-[10px] text-ohmega-green opacity-0 group-hover:opacity-100 transition font-bold flex-shrink-0">
                  Selecionar
                </span>
              )}
              {canCreate && !onSelect && (
                <button
                  onClick={e => { e.stopPropagation(); handleDelete(role.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90 flex-shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {/* Formulário de criação */}
          {showForm && (
            <div className="bg-[#161616] border border-ohmega-green/20 rounded-xl p-4 space-y-3 mt-2">
              <p className="text-xs font-bold text-ohmega-green uppercase tracking-wider">Novo cargo</p>
              <input
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Nome do cargo *"
                autoFocus
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
              />
              <input
                type="text"
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Descrição (opcional)"
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
              />
              <div>
                <p className="text-[10px] text-gray-500 mb-1.5">Cor do cargo</p>
                <div className="flex gap-2 flex-wrap">
                  {ROLE_COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                      className={`w-6 h-6 rounded-full transition-all hover:scale-110 active:scale-95 ${form.color === c ? 'ring-2 ring-white ring-offset-1 ring-offset-[#161616] scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex gap-2">
                <button onClick={() => { setShowForm(false); setError(''); }}
                  className="flex-1 py-2 rounded-xl border border-gray-700 text-gray-400 text-sm font-bold hover:bg-gray-800 transition active:scale-95">
                  Cancelar
                </button>
                <button onClick={handleCreate} disabled={saving || !form.name.trim()}
                  className="flex-1 py-2 rounded-xl bg-ohmega-green text-ohmega-dark text-sm font-bold hover:bg-emerald-400 transition disabled:opacity-50 active:scale-95">
                  {saving ? 'Criando...' : 'Criar cargo'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 flex-shrink-0 space-y-2">
          {onSelect && (
            <button onClick={() => onSelect({ name: '', description: '' })}
              className="w-full py-2.5 rounded-xl border border-dashed border-gray-700 text-gray-500 text-xs font-bold hover:border-gray-600 hover:text-gray-400 transition active:scale-95">
              Digitar cargo manualmente
            </button>
          )}
          {canCreate && !showForm && (
            <button onClick={() => setShowForm(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-ohmega-green/10 border border-ohmega-green/25 text-ohmega-green text-xs font-bold hover:bg-ohmega-green/20 transition active:scale-95">
              <Plus className="w-3.5 h-3.5" />Criar novo cargo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

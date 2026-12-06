import type { Dispatch, SetStateAction } from 'react';
import { X } from 'lucide-react';
import type { FormularioProjeto, UsuarioProjeto } from '../types';
import { COVER_COLORS, PROJ_STATUSES } from '../view';

interface Props {
  open: boolean;
  form: FormularioProjeto | null;
  setForm: Dispatch<SetStateAction<FormularioProjeto | null>>;
  allUsers: UsuarioProjeto[];
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
}

/** O modal "Editar Projeto": título, descrição, status, prioridade, datas, horas, revisor e cor. */
export default function EditarProjetoModal({
  open,
  form,
  setForm,
  allUsers,
  saving,
  onClose,
  onSave,
}: Props) {
  if (!open || !form) return null;
  const set = (patch: Partial<FormularioProjeto>) => setForm(f => (f ? { ...f, ...patch } : f));

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 className="text-xl font-bold">⚙️ Editar Projeto</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Título */}
          <input
            type="text"
            value={form.title}
            onChange={e => set({ title: e.target.value })}
            placeholder="Título do projeto *"
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-ohmega-green outline-none transition"
          />
          {/* Descrição */}
          <textarea
            value={form.description ?? ''}
            onChange={e => set({ description: e.target.value })}
            placeholder="Descrição do projeto"
            rows={3}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-ohmega-green outline-none transition resize-none"
          />
          {/* Status + Prioridade */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Status</label>
              <select
                value={form.status}
                onChange={e => set({ status: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm capitalize"
              >
                {PROJ_STATUSES.map(s => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Prioridade</label>
              <select
                value={form.priority ?? 'media'}
                onChange={e => set({ priority: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm"
              >
                <option value="alta">🔴 Alta</option>
                <option value="media">🟡 Média</option>
                <option value="baixa">🟢 Baixa</option>
              </select>
            </div>
          </div>
          {/* Datas */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Início</label>
              <input
                type="date"
                value={form.start_date ?? ''}
                onChange={e => set({ start_date: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">
                Prazo / Entrega
              </label>
              <input
                type="date"
                value={form.end_date ?? ''}
                onChange={e => set({ end_date: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none transition text-sm"
              />
            </div>
          </div>
          {/* Horas + Revisor */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">
                Horas estimadas
              </label>
              <input
                type="number"
                min={0}
                value={form.estimated_hours ?? ''}
                onChange={e => set({ estimated_hours: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none transition text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">
                Revisor / Orientador
              </label>
              <select
                value={form.reviewer_id ?? ''}
                onChange={e => set({ reviewer_id: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm"
              >
                <option value="">Nenhum</option>
                {allUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* Cor */}
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">
              Cor de destaque
            </label>
            <div className="flex gap-2 flex-wrap">
              {COVER_COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => set({ cover_color: c })}
                  className={`w-8 h-8 rounded-full border-2 transition-all active:scale-90 ${form.cover_color === c ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <button
            onClick={onSave}
            disabled={saving || !form.title}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? 'Salvando...' : 'Salvar Alterações ✅'}
          </button>
        </div>
      </div>
    </div>
  );
}

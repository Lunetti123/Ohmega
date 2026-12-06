import type { Dispatch, SetStateAction } from 'react';
import { X } from 'lucide-react';
import type { FormularioMembro, UsuarioProjeto } from '../types';
import { MEMBER_ROLES } from '../view';

interface Props {
  open: boolean;
  form: FormularioMembro;
  setForm: Dispatch<SetStateAction<FormularioMembro>>;
  /** As contas que ainda não estão no projeto. */
  availableUsers: UsuarioProjeto[];
  saving: boolean;
  onClose: () => void;
  onSave: () => void;
}

/** O modal "Adicionar Membro": escolher a conta e a função no projeto. */
export default function MembroModal({
  open,
  form,
  setForm,
  availableUsers,
  saving,
  onClose,
  onSave,
}: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 className="text-xl font-bold">Adicionar Membro</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition active:scale-90"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block">Usuário</label>
            <select
              value={form.user_id}
              onChange={e => setForm({ ...form, user_id: e.target.value })}
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none"
            >
              <option value="">Selecione...</option>
              {availableUsers.map(u => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">
              Função no projeto
            </label>
            <div className="flex gap-2">
              {MEMBER_ROLES.map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setForm({ ...form, role: r })}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all capitalize active:scale-95 ${form.role === r ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={onSave}
            disabled={saving || !form.user_id}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? 'Adicionando...' : 'Adicionar Membro ⚡'}
          </button>
        </div>
      </div>
    </div>
  );
}

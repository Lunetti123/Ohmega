import { Pencil, X } from 'lucide-react';
import type { ProjetoForm } from '../../../lib/schemas';
import type { UsuarioRevisor } from '../types';
import { getTypeCfg } from '../view';
import ProjetoFormFields from './ProjetoFormFields';

interface EditarProjetoModalProps {
  form: ProjetoForm;
  onFormChange: (form: ProjetoForm) => void;
  users: UsuarioRevisor[];
  saving: boolean;
  onSave: () => void;
  onClose: () => void;
}

export default function EditarProjetoModal({
  form: editForm,
  onFormChange,
  users,
  saving: savingEdit,
  onSave,
  onClose,
}: EditarProjetoModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 border-b border-gray-800 flex justify-between items-center sticky top-0 bg-[#1e1e1e] z-10">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Pencil className="w-4 h-4 text-ohmega-green" />
            Editar {getTypeCfg(editForm.type).emoji} {getTypeCfg(editForm.type).label}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition active:scale-90"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">
          <ProjetoFormFields form={editForm} onChange={onFormChange} users={users} />
          <button
            onClick={onSave}
            disabled={savingEdit || !editForm.title}
            className="w-full mt-5 py-3 rounded-xl font-bold text-base text-white transition-all disabled:opacity-50 active:scale-[0.98] hover:brightness-110"
            style={{ backgroundColor: getTypeCfg(editForm.type).color }}
          >
            {savingEdit ? 'Salvando...' : 'Salvar Alterações ⚡'}
          </button>
        </div>
      </div>
    </div>
  );
}

import { ArrowLeft, ChevronRight, X } from 'lucide-react';
import type { ProjetoForm } from '../../../lib/schemas';
import type { UsuarioRevisor } from '../types';
import { TYPES, getTypeCfg } from '../view';
import ProjetoFormFields from './ProjetoFormFields';

interface NovoProjetoModalProps {
  /** 0 escolhe o tipo; 1 preenche o formulário. */
  step: 0 | 1;
  onStepChange: (step: 0 | 1) => void;
  form: ProjetoForm;
  onFormChange: (form: ProjetoForm) => void;
  users: UsuarioRevisor[];
  saving: boolean;
  onSelectType: (typeKey: string) => void;
  onCreate: () => void;
  onClose: () => void;
}

/** Criar registro em duas etapas: primeiro o tipo, depois os campos daquele tipo. */
export default function NovoProjetoModal({
  step: formStep,
  onStepChange: setFormStep,
  form,
  onFormChange,
  users,
  saving,
  onSelectType,
  onCreate,
  onClose,
}: NovoProjetoModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Step 0 — Tipo */}
        {formStep === 0 && (
          <>
            <div className="p-6 border-b border-gray-800 flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Criar novo registro</h2>
                <p className="text-sm text-gray-500 mt-1">
                  Selecione o tipo para os campos corretos
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition active:scale-90 mt-0.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              {TYPES.map(t => (
                <button
                  key={t.key}
                  onClick={() => onSelectType(t.key)}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.01] active:scale-[0.99] text-left group"
                  style={{ backgroundColor: t.color + '0D', borderColor: t.color + '40' }}
                >
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                    style={{ backgroundColor: t.color + '20' }}
                  >
                    {t.emoji}
                  </div>
                  <div className="flex-1">
                    <p className="font-extrabold text-base" style={{ color: t.color }}>
                      {t.label}
                    </p>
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
              <button
                onClick={() => setFormStep(0)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition active:scale-90"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex-1">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {getTypeCfg(form.type).emoji} Novo {getTypeCfg(form.type).label}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition active:scale-90"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <ProjetoFormFields form={form} onChange={onFormChange} users={users} />
              <div className="mt-5 space-y-3">
                <button
                  onClick={onCreate}
                  disabled={saving || !form.title}
                  className="w-full py-3 rounded-xl font-bold text-base text-white transition-all disabled:opacity-50 active:scale-[0.98] hover:brightness-110"
                  style={{ backgroundColor: getTypeCfg(form.type).color }}
                >
                  {saving ? 'Criando... ⚡' : `Criar ${getTypeCfg(form.type).label} ⚡`}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

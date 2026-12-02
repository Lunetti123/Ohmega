import { Layers, X } from 'lucide-react';
import type { NovaEquipeForm } from '../types';
import { TEAM_COLORS } from '../view';

interface NovaEquipeModalProps {
  form: NovaEquipeForm;
  onChange: (form: NovaEquipeForm) => void;
  saving: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

export default function NovaEquipeModal({
  form: teamForm,
  onChange: setTeamForm,
  saving: savingTeam,
  onSubmit,
  onClose,
}: NovaEquipeModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipe-modal-title"
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 id="equipe-modal-title" className="text-xl font-bold flex items-center gap-2">
            <Layers className="w-5 h-5 text-ohmega-green" />
            Nova Equipe
          </h2>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="text-gray-400 hover:text-white transition active:scale-90"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {/* Preview */}
          <div className="rounded-xl overflow-hidden border border-gray-700">
            <div className="h-1.5" style={{ backgroundColor: teamForm.color }} />
            <div className="px-4 py-3 bg-[#121212] flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
                style={{ backgroundColor: teamForm.color + '20', color: teamForm.color }}
              >
                {teamForm.name.charAt(0).toUpperCase() || '?'}
              </div>
              <span className="font-bold text-white text-sm">
                {teamForm.name || 'Nome da equipe'}
              </span>
            </div>
          </div>

          <input
            type="text"
            value={teamForm.name}
            onChange={e => setTeamForm({ ...teamForm, name: e.target.value })}
            placeholder="Nome da equipe *"
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition"
          />

          <textarea
            value={teamForm.description}
            onChange={e => setTeamForm({ ...teamForm, description: e.target.value })}
            placeholder="Descrição (opcional)"
            rows={2}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none"
          />

          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">Cor da equipe</label>
            <div className="flex gap-2 flex-wrap">
              {TEAM_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTeamForm({ ...teamForm, color: c })}
                  className={`w-8 h-8 rounded-full transition-all hover:scale-125 active:scale-95 ${teamForm.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1e1e1e] scale-110' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            onClick={onSubmit}
            disabled={savingTeam || !teamForm.name.trim()}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {savingTeam ? 'Criando...' : 'Criar Equipe ⚡'}
          </button>
        </div>
      </div>
    </div>
  );
}

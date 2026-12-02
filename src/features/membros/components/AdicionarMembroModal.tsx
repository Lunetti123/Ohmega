import { X } from 'lucide-react';
import type { CargoEquipe, Membro, MembroEquipe, NovoMembroEquipeForm } from '../types';
import { getRoleCfg } from '../view';

interface AdicionarMembroModalProps {
  /** Equipe que vai receber a pessoa. */
  teamId: string;
  members: Membro[];
  teamMembers: Record<string, MembroEquipe[]>;
  teamRoles: CargoEquipe[];
  canCreateRoles: boolean;
  form: NovoMembroEquipeForm;
  onChange: (form: NovoMembroEquipeForm) => void;
  saving: boolean;
  onSubmit: () => void;
  onClose: () => void;
  newCargoName: string;
  onNewCargoNameChange: (value: string) => void;
  savingCargo: boolean;
  onQuickCreateCargo: () => void;
}

export default function AdicionarMembroModal({
  teamId,
  members,
  teamMembers,
  teamRoles,
  canCreateRoles,
  form: addMemberForm,
  onChange: setAddMemberForm,
  saving: savingMember,
  onSubmit,
  onClose,
  newCargoName,
  onNewCargoNameChange,
  savingCargo,
  onQuickCreateCargo,
}: AdicionarMembroModalProps) {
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
            <label className="text-xs font-semibold text-gray-400 mb-1 block">Membro</label>
            <select
              value={addMemberForm.user_id}
              onChange={e => setAddMemberForm({ ...addMemberForm, user_id: e.target.value })}
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none"
            >
              <option value="">Selecione um membro...</option>
              {members
                .filter(m => !teamMembers[teamId]?.some(tm => tm.user_id === m.id))
                .map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {getRoleCfg(m.role).label}
                    {m.role === 'public' ? ' ⚠️' : ''}
                  </option>
                ))}
            </select>
            {addMemberForm.user_id &&
              members.find(m => m.id === addMemberForm.user_id)?.role === 'public' && (
                <p className="text-[10px] text-yellow-400 mt-1 flex items-center gap-1">
                  ⚠️ Esta pessoa está em aguardo — considere promovê-la na aba Membros
                </p>
              )}
          </div>

          {/* Cargo na equipe */}
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block">
              Cargo na equipe <span className="text-gray-600">(opcional)</span>
            </label>
            <select
              value={addMemberForm.sub_role}
              onChange={e => {
                const selected = teamRoles.find(r => r.name === e.target.value);
                setAddMemberForm({
                  ...addMemberForm,
                  sub_role: e.target.value,
                  sub_role_description: selected?.description ?? '',
                });
              }}
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm"
            >
              <option value="">Sem cargo específico</option>
              {teamRoles.map(r => (
                <option key={r.id} value={r.name}>
                  {r.name}
                  {r.description ? ` · ${r.description}` : ''}
                </option>
              ))}
            </select>

            {/* Criar cargo rápido */}
            {canCreateRoles && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newCargoName}
                  onChange={e => onNewCargoNameChange(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && onQuickCreateCargo()}
                  placeholder="+ Criar novo cargo (ex: Programador)..."
                  className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:border-ohmega-green outline-none transition"
                />
                <button
                  type="button"
                  onClick={onQuickCreateCargo}
                  disabled={savingCargo || !newCargoName.trim()}
                  className="px-3 py-2 bg-ohmega-green/20 border border-ohmega-green/30 text-ohmega-green rounded-xl text-xs font-bold hover:bg-ohmega-green/30 transition disabled:opacity-50 active:scale-95"
                >
                  {savingCargo ? '...' : 'Criar'}
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block">
              Descrição do cargo <span className="text-gray-600">(opcional)</span>
            </label>
            <input
              type="text"
              value={addMemberForm.sub_role_description}
              onChange={e =>
                setAddMemberForm({ ...addMemberForm, sub_role_description: e.target.value })
              }
              placeholder="Breve descrição das responsabilidades..."
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm focus:border-ohmega-green outline-none transition"
            />
          </div>
          <button
            onClick={onSubmit}
            disabled={savingMember || !addMemberForm.user_id}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {savingMember ? 'Adicionando...' : 'Adicionar à Equipe ⚡'}
          </button>
        </div>
      </div>
    </div>
  );
}

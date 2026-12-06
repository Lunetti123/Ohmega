import { Plus, Trash2 } from 'lucide-react';
import type { AtividadeProjeto, MembroProjeto, UsuarioProjeto } from '../types';
import { computedHoursByMember } from '../view';

interface Props {
  members: MembroProjeto[];
  allUsers: UsuarioProjeto[];
  activities: AtividadeProjeto[];
  canManage: boolean;
  onAdd: () => void;
  onRemove: (memberId: string) => void;
}

/** A aba "Membros": quem está no projeto, a função e as horas registradas de cada um. */
export default function AbaMembros({
  members,
  allUsers,
  activities,
  canManage,
  onAdd,
  onRemove,
}: Props) {
  return (
    <div className="animate-fade-in-up space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg">Membros do Projeto ({members.length})</h2>
        {canManage && (
          <button
            onClick={onAdd}
            className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        )}
      </div>
      {members.length === 0 && (
        <p className="text-gray-500 text-center py-12">Nenhum membro adicionado ainda.</p>
      )}
      {members.map(m => {
        const u = allUsers.find(u => u.id === m.user_id);
        return (
          <div
            key={m.id}
            className="bg-[#161616] border border-gray-800 rounded-2xl p-4 flex items-center gap-4 hover:border-gray-700 transition"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
              {u?.avatar_url ? (
                <img
                  src={u.avatar_url}
                  alt={u?.name ?? 'Avatar'}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                (u?.name?.charAt(0).toUpperCase() ?? '?')
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white mb-0.5">{u?.name ?? 'Membro'}</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 capitalize px-2 py-0.5 border border-gray-700 bg-gray-800/50 rounded-lg">
                  {m.role}
                </span>
                <span className="text-[11px] font-semibold text-gray-400">
                  {computedHoursByMember(activities, m.user_id)}h registradas
                </span>
              </div>
            </div>
            {canManage && (
              <button
                onClick={() => onRemove(m.id)}
                className="text-gray-500 hover:text-red-400 transition active:scale-90 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

import { Plus, X, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import type { Equipe, Membro, MembroEquipe } from '../types';

interface EquipeCardProps {
  team: Equipe;
  /** Quem está na equipe. */
  teamMembers: MembroEquipe[];
  /** Todas as contas, para achar o nome e o avatar de cada participante. */
  members: Membro[];
  expanded: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onRemoveMember: (teamMemberId: string) => void;
  onAddMember: () => void;
}

export default function EquipeCard({
  team,
  teamMembers: tms,
  members,
  expanded: isExpanded,
  canEdit,
  canDelete,
  onToggle,
  onDelete,
  onRemoveMember,
  onAddMember,
}: EquipeCardProps) {
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden hover:border-gray-700 transition-all">
      {/* Faixa de cor */}
      <div className="h-1" style={{ backgroundColor: team.color }} />

      {/* Cabeçalho da equipe */}
      <div className="p-5 flex items-center gap-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-lg"
          style={{
            backgroundColor: team.color + '20',
            color: team.color,
            border: `1px solid ${team.color}40`,
          }}
        >
          {team.name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-extrabold text-white text-base">{team.name}</p>
          {team.description && (
            <p className="text-xs text-gray-500 mt-0.5 truncate">{team.description}</p>
          )}
          <p className="text-xs text-gray-600 mt-0.5">
            {tms.length} membro{tms.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {canDelete && (
            <button
              onClick={onDelete}
              className="p-2 rounded-xl text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onToggle}
            className="p-2 rounded-xl text-gray-500 hover:text-white hover:bg-white/5 transition active:scale-90"
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Membros da equipe (expandido) */}
      {isExpanded && (
        <div className="border-t border-gray-800 p-4 space-y-2">
          {tms.length === 0 && (
            <p className="text-gray-600 text-xs text-center py-4">
              Nenhum membro nesta equipe ainda.
            </p>
          )}
          {tms.map(tm => {
            const u = members.find(m => m.id === tm.user_id);
            return (
              <div
                key={tm.id}
                className="flex items-center gap-3 bg-[#0e0e0e] rounded-xl p-3 border border-gray-800 group"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-xs font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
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
                  <p className="font-bold text-sm text-white">{u?.name ?? 'Membro'}</p>
                  {tm.sub_role && (
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                      <span className="font-semibold" style={{ color: team.color }}>
                        {tm.sub_role}
                      </span>
                      {tm.sub_role_description && ` · ${tm.sub_role_description}`}
                    </p>
                  )}
                </div>
                {canEdit && (
                  <button
                    onClick={() => onRemoveMember(tm.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {canEdit && (
            <button
              onClick={onAddMember}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-gray-700 text-gray-500 hover:text-ohmega-green hover:border-ohmega-green/40 text-xs font-bold transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar membro à equipe
            </button>
          )}
        </div>
      )}
    </div>
  );
}

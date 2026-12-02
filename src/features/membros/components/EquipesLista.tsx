import { Layers } from 'lucide-react';
import type { Equipe, Membro, MembroEquipe } from '../types';
import EquipeCard from './EquipeCard';

interface EquipesListaProps {
  teams: Equipe[];
  teamMembers: Record<string, MembroEquipe[]>;
  members: Membro[];
  expandedTeam: string | null;
  canEditRoles: boolean;
  canDeleteTeam: (team: Equipe) => boolean;
  onToggleTeam: (teamId: string) => void;
  onDeleteTeam: (team: Equipe) => void;
  onRemoveMember: (teamMemberId: string) => void;
  onAddMember: (teamId: string) => void;
}

/** Aba "Equipes": uma ficha por equipe, que abre para mostrar quem participa. */
export default function EquipesLista({
  teams,
  teamMembers,
  members,
  expandedTeam,
  canEditRoles,
  canDeleteTeam,
  onToggleTeam,
  onDeleteTeam,
  onRemoveMember,
  onAddMember,
}: EquipesListaProps) {
  return (
    <div className="animate-fade-in-up space-y-4">
      {teams.length === 0 && (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-2xl bg-ohmega-green/5 border border-ohmega-green/10 flex items-center justify-center mx-auto mb-5">
            <Layers className="w-10 h-10 text-ohmega-green/30" />
          </div>
          <p className="text-gray-400 font-bold text-lg">Nenhuma equipe cadastrada</p>
          {canEditRoles && (
            <p className="text-gray-600 text-sm mt-2">
              Clique em <span className="text-ohmega-green font-bold">+ Nova Equipe</span> para
              começar!
            </p>
          )}
        </div>
      )}

      {teams.map(team => (
        <EquipeCard
          key={team.id}
          team={team}
          teamMembers={teamMembers[team.id] ?? []}
          members={members}
          expanded={expandedTeam === team.id}
          canEdit={canEditRoles}
          canDelete={canDeleteTeam(team)}
          onToggle={() => onToggleTeam(team.id)}
          onDelete={() => onDeleteTeam(team)}
          onRemoveMember={onRemoveMember}
          onAddMember={() => onAddMember(team.id)}
        />
      ))}
    </div>
  );
}

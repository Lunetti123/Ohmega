import { Search, Users } from 'lucide-react';
import { getAssignableRoles, type Role } from '../../../lib/permissions';
import type { Equipe, Membro, MembroEquipe } from '../types';
import { ROLE_OPTIONS, getMemberTeams } from '../view';
import MembroCard from './MembroCard';

interface MembrosListaProps {
  /** Contas já filtradas pela busca e pelo cargo. */
  members: Membro[];
  search: string;
  onSearchChange: (value: string) => void;
  filterRole: string;
  onFilterRoleChange: (value: string) => void;
  teams: Equipe[];
  teamMembers: Record<string, MembroEquipe[]>;
  currentUserId: string;
  currentUserRole: Role;
  canEditRoles: boolean;
  changingRole: string | null;
  onRoleChange: (member: Membro, role: string) => void;
}

/** Aba "Membros": busca, filtro por cargo e a lista de contas. */
export default function MembrosLista({
  members,
  search,
  onSearchChange,
  filterRole,
  onFilterRoleChange,
  teams,
  teamMembers,
  currentUserId,
  currentUserRole,
  canEditRoles,
  changingRole,
  onRoleChange,
}: MembrosListaProps) {
  const assignable = getAssignableRoles(currentUserRole);
  const roleOptions = ROLE_OPTIONS.filter(r => assignable.includes(r.key));

  return (
    <div className="animate-fade-in-up space-y-4">
      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Buscar por nome ou e-mail..."
            className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
          />
        </div>
        <select
          value={filterRole}
          onChange={e => onFilterRoleChange(e.target.value)}
          className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer"
        >
          <option value="all">Todos os cargos</option>
          {ROLE_OPTIONS.map(r => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Lista */}
      {members.length === 0 && (
        <div className="text-center py-16 text-gray-600">
          <Users className="w-14 h-14 mx-auto mb-3 opacity-40" />
          <p className="font-bold">Nenhum membro encontrado</p>
        </div>
      )}
      {members.map(m => {
        const isSelf = m.id === currentUserId;
        return (
          <MembroCard
            key={m.id}
            member={m}
            isSelf={isSelf}
            memberTeams={getMemberTeams(m.id, teams, teamMembers)}
            canEditRole={!isSelf && canEditRoles}
            roleOptions={roleOptions}
            changing={changingRole === m.id}
            onRoleChange={role => onRoleChange(m, role)}
          />
        );
      })}
    </div>
  );
}

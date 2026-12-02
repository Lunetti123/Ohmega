import { useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProfile } from '../features/auth/useAuth';
import {
  ROLE_LABELS,
  canCreateTeamRoles,
  canDeleteAnyTeam,
  canManageMembers,
} from '../lib/permissions';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import ConfirmDeleteWithInput from '../components/ConfirmDeleteWithInput';
import LoadingScreen from '../components/LoadingScreen';
import TeamRoleModal from '../components/TeamRoleModal';
import { exportMembrosCSV, exportMembrosPDF } from '../features/membros/exportar';
import { useDadosEquipe } from '../features/membros/useDadosEquipe';
import { useEquipes } from '../features/membros/useEquipes';
import { useMembrosDeEquipe } from '../features/membros/useMembrosDeEquipe';
import { useMudarCargo } from '../features/membros/useMudarCargo';
import type { AbaMembros, Equipe } from '../features/membros/types';
import { computeStats, filterMembers } from '../features/membros/view';
import MembrosHeader from '../features/membros/components/MembrosHeader';
import MembrosStats from '../features/membros/components/MembrosStats';
import MembrosAbas from '../features/membros/components/MembrosAbas';
import MembrosLista from '../features/membros/components/MembrosLista';
import EquipesLista from '../features/membros/components/EquipesLista';
import NovaEquipeModal from '../features/membros/components/NovaEquipeModal';
import AdicionarMembroModal from '../features/membros/components/AdicionarMembroModal';

export default function Membros() {
  useDocumentTitle('Gerir Equipe');
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const [tab, setTab] = useState<AbaMembros>('membros');
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [showRoleModal, setShowRoleModal] = useState(false);

  const { loading, members, teams, teamMembers, teamRoles, reload } = useDadosEquipe();
  const cargos = useMudarCargo({ profile, members, addToast, reload });
  const equipes = useEquipes({ profile, addToast, reload });
  const daEquipe = useMembrosDeEquipe({ profile, members, addToast, reload });

  // secretario pode aprovar/promover membros aguardando, mas não rebaixar quem já tem acesso
  const canEditRoles = canManageMembers(profile.role);
  const canCreateRoles = canCreateTeamRoles(profile.role);
  const canDeleteTeam = (team: Equipe) =>
    canDeleteAnyTeam(profile.role) || team.created_by === profile.id;

  const exportCSV = () => {
    exportMembrosCSV({ members, teams, teamMembers });
    addToast('Lista exportada! 📋');
  };

  const exportPDF = () => {
    exportMembrosPDF({ members, teams, teamMembers });
    addToast('PDF exportado! 📄');
  };

  if (loading) return <LoadingScreen message="Identificando os condutores..." />;

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-5xl mx-auto p-4 md:p-8">
          <MembrosHeader
            tab={tab}
            canEditRoles={canEditRoles}
            canCreateRoles={canCreateRoles}
            onExportCSV={exportCSV}
            onExportPDF={exportPDF}
            onOpenRoles={() => setShowRoleModal(true)}
            onNewTeam={() => equipes.setShowTeamModal(true)}
          />

          <MembrosStats stats={computeStats(members, teams.length)} />

          <MembrosAbas tab={tab} onChange={setTab} />

          {tab === 'membros' && (
            <MembrosLista
              members={filterMembers(members, search, filterRole)}
              search={search}
              onSearchChange={setSearch}
              filterRole={filterRole}
              onFilterRoleChange={setFilterRole}
              teams={teams}
              teamMembers={teamMembers}
              currentUserId={profile.id}
              currentUserRole={profile.role}
              canEditRoles={canEditRoles}
              changingRole={cargos.changingRole}
              onRoleChange={(member, role) =>
                role === 'public'
                  ? cargos.setConfirmDemote({ id: member.id, name: member.name })
                  : cargos.handleRoleChange(member.id, member.name, role)
              }
            />
          )}

          {tab === 'equipes' && (
            <EquipesLista
              teams={teams}
              teamMembers={teamMembers}
              members={members}
              expandedTeam={equipes.expandedTeam}
              canEditRoles={canEditRoles}
              canDeleteTeam={canDeleteTeam}
              onToggleTeam={teamId =>
                equipes.setExpandedTeam(equipes.expandedTeam === teamId ? null : teamId)
              }
              onDeleteTeam={team => equipes.setConfirmDelTeam({ id: team.id, name: team.name })}
              onRemoveMember={daEquipe.handleRemoveMemberFromTeam}
              onAddMember={daEquipe.openAddMember}
            />
          )}
        </div>
      </main>

      {equipes.showTeamModal && (
        <NovaEquipeModal
          form={equipes.teamForm}
          onChange={equipes.setTeamForm}
          saving={equipes.savingTeam}
          onSubmit={equipes.handleCreateTeam}
          onClose={() => equipes.setShowTeamModal(false)}
        />
      )}

      {daEquipe.showAddMemberModal && (
        <AdicionarMembroModal
          teamId={daEquipe.showAddMemberModal}
          members={members}
          teamMembers={teamMembers}
          teamRoles={teamRoles}
          canCreateRoles={canCreateRoles}
          form={daEquipe.addMemberForm}
          onChange={daEquipe.setAddMemberForm}
          saving={daEquipe.savingMember}
          onSubmit={daEquipe.handleAddMemberToTeam}
          onClose={() => daEquipe.setShowAddMemberModal(null)}
          newCargoName={daEquipe.newCargoName}
          onNewCargoNameChange={daEquipe.setNewCargoName}
          savingCargo={daEquipe.savingCargo}
          onQuickCreateCargo={daEquipe.handleQuickCreateCargo}
        />
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!cargos.confirmDemote}
        title="Remover Acesso"
        message={`Tem certeza que deseja remover o acesso de "${cargos.confirmDemote?.name}"? O cargo voltará para "${ROLE_LABELS.public}".`}
        confirmLabel="Remover Acesso"
        danger
        onConfirm={cargos.handleDemote}
        onCancel={() => cargos.setConfirmDemote(null)}
      />
      <ConfirmDeleteWithInput
        open={!!equipes.confirmDelTeam}
        title="Apagar Equipe"
        message="Todos os membros serão removidos desta equipe. Esta ação não pode ser desfeita."
        confirmationText={equipes.confirmDelTeam?.name ?? ''}
        confirmLabel="Apagar Equipe"
        onConfirm={equipes.handleDeleteTeam}
        onCancel={() => equipes.setConfirmDelTeam(null)}
      />
      <TeamRoleModal
        open={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        roles={teamRoles}
        canCreate={canCreateRoles}
        profile={profile}
        onRolesChanged={reload}
      />
    </>
  );
}

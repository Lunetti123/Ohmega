import { useState } from 'react';
import { errorText } from '../../lib/db';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import { addTeamMember, createTeamRole, removeTeamMember } from './api';
import type { Membro, NovoMembroEquipeForm } from './types';

interface Params {
  profile: Profile;
  members: Membro[];
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

const EMPTY_MEMBER_FORM: NovoMembroEquipeForm = {
  user_id: '',
  sub_role: '',
  sub_role_description: '',
};

/** Colocar e tirar pessoas de uma equipe, e criar um cargo de equipe na hora de escolher. */
export function useMembrosDeEquipe({ profile, members, addToast, reload }: Params) {
  const [showAddMemberModal, setShowAddMemberModal] = useState<string | null>(null); // team_id
  const [addMemberForm, setAddMemberForm] = useState<NovoMembroEquipeForm>(EMPTY_MEMBER_FORM);
  const [savingMember, setSavingMember] = useState(false);
  const [newCargoName, setNewCargoName] = useState('');
  const [savingCargo, setSavingCargo] = useState(false);

  const openAddMember = (teamId: string) => {
    setShowAddMemberModal(teamId);
    setAddMemberForm(EMPTY_MEMBER_FORM);
  };

  const handleAddMemberToTeam = async () => {
    if (!addMemberForm.user_id || !showAddMemberModal) return;
    setSavingMember(true);
    try {
      const u = members.find(m => m.id === addMemberForm.user_id);
      const { error } = await addTeamMember({
        team_id: showAddMemberModal,
        user_id: addMemberForm.user_id,
        sub_role: addMemberForm.sub_role.trim() || null,
        sub_role_description: addMemberForm.sub_role_description.trim() || null,
      });
      if (error) throw error;
      addToast(`${u?.name} adicionado à equipe! ⚡`);
      setShowAddMemberModal(null);
      setAddMemberForm(EMPTY_MEMBER_FORM);
      reload();
    } catch (e) {
      addToast('🔥 Fusível queimado! ' + errorText(e), 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const handleQuickCreateCargo = async () => {
    const name = newCargoName.trim();
    if (!name) return;
    setSavingCargo(true);
    try {
      const { error } = await createTeamRole(name, profile.id);
      if (error) throw error;
      setNewCargoName('');
      addToast(`Cargo "${name}" criado! ⚡`);
      reload();
    } catch (e) {
      addToast('Erro ao criar cargo: ' + errorText(e), 'error');
    } finally {
      setSavingCargo(false);
    }
  };

  const handleRemoveMemberFromTeam = async (teamMemberId: string) => {
    await removeTeamMember(teamMemberId);
    addToast('Membro removido da equipe.', 'warning');
    reload();
  };

  return {
    showAddMemberModal,
    setShowAddMemberModal,
    addMemberForm,
    setAddMemberForm,
    savingMember,
    newCargoName,
    setNewCargoName,
    savingCargo,
    openAddMember,
    handleAddMemberToTeam,
    handleQuickCreateCargo,
    handleRemoveMemberFromTeam,
  };
}

import { useState } from 'react';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import { equipeSchema, getFirstZodError } from '../../lib/schemas';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import { createTeam, deleteTeam } from './api';
import type { NovaEquipeForm } from './types';
import { DEFAULT_TEAM_COLOR } from './view';

interface Params {
  profile: Profile;
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

const EMPTY_TEAM_FORM: NovaEquipeForm = { name: '', description: '', color: DEFAULT_TEAM_COLOR };

/** Criar e apagar equipes, mais qual equipe está aberta na lista. */
export function useEquipes({ profile, addToast, reload }: Params) {
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [teamForm, setTeamForm] = useState<NovaEquipeForm>(EMPTY_TEAM_FORM);
  const [savingTeam, setSavingTeam] = useState(false);
  const [confirmDelTeam, setConfirmDelTeam] = useState<{ id: string; name: string } | null>(null);

  const handleCreateTeam = async () => {
    const validationError = getFirstZodError(equipeSchema, teamForm);
    if (validationError) {
      addToast(validationError, 'error');
      return;
    }
    setSavingTeam(true);
    try {
      const { error } = await createTeam({
        name: teamForm.name.trim(),
        description: teamForm.description.trim() || null,
        color: teamForm.color,
        created_by: profile.id,
      });
      if (error) throw error;
      await logAudit('Criou equipe', teamForm.name, 'team', undefined);
      addToast('Equipe criada! ⚡');
      setShowTeamModal(false);
      setTeamForm(EMPTY_TEAM_FORM);
      reload();
    } catch (e) {
      addToast('🔥 Fusível queimado! ' + errorText(e), 'error');
    } finally {
      setSavingTeam(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!confirmDelTeam) return;
    await deleteTeam(confirmDelTeam.id);
    setConfirmDelTeam(null);
    addToast('Equipe removida.', 'warning');
    reload();
  };

  return {
    expandedTeam,
    setExpandedTeam,
    showTeamModal,
    setShowTeamModal,
    teamForm,
    setTeamForm,
    savingTeam,
    confirmDelTeam,
    setConfirmDelTeam,
    handleCreateTeam,
    handleDeleteTeam,
  };
}

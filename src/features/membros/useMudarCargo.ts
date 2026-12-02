import { useState } from 'react';
import { logAudit } from '../../lib/audit';
import { canChangeRole } from '../../lib/permissions';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import { changeUserRole } from './api';
import type { Membro } from './types';

interface Params {
  profile: Profile;
  members: Membro[];
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

/** Troca de cargo de uma conta, com a confirmação extra de quem é devolvido para "Acesso pendente". */
export function useMudarCargo({ profile, members, addToast, reload }: Params) {
  const [confirmDemote, setConfirmDemote] = useState<{ id: string; name: string | null } | null>(
    null,
  );
  const [changingRole, setChangingRole] = useState<string | null>(null);

  const handleRoleChange = async (userId: string, userName: string | null, newRole: string) => {
    if (userId === profile.id) {
      addToast('Você não pode alterar o seu próprio cargo.', 'warning');
      return;
    }
    // secretario não pode promover a developer/professora/admin nem rebaixar esses cargos
    const targetMember = members.find(m => m.id === userId);
    if (!canChangeRole(profile.role, targetMember?.role, newRole)) {
      addToast('Secretário não pode alterar cargos de liderança.', 'warning');
      return;
    }
    setChangingRole(userId);
    try {
      const result = await changeUserRole(userId, newRole);
      if (!result.ok) {
        addToast(result.message, result.kind === 'denied' ? 'warning' : 'error');
        return;
      }
      await logAudit('Alterou role', `${userName}: → ${newRole}`, 'user', userId);
      addToast(`Cargo de ${userName} atualizado.`);
      reload();
    } catch {
      addToast('Erro ao alterar cargo.', 'error');
    } finally {
      setChangingRole(null);
    }
  };

  const handleDemote = async () => {
    if (!confirmDemote) return;
    await handleRoleChange(confirmDemote.id, confirmDemote.name, 'public');
    setConfirmDemote(null);
  };

  return { confirmDemote, setConfirmDemote, changingRole, handleRoleChange, handleDemote };
}

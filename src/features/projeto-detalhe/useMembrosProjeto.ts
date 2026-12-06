import { useState } from 'react';
import type { ToastType } from '../../components/Toast';
import { errorText } from '../../lib/db';
import { logAudit } from '../../lib/audit';
import { createMember, deleteMember } from './api';
import type { FormularioMembro, ProjetoDetalhado, UsuarioProjeto } from './types';
import { EMPTY_MEMBER_FORM } from './view';

interface Params {
  id: string;
  project: ProjetoDetalhado | null;
  allUsers: UsuarioProjeto[];
  addToast: (message: string, type?: ToastType) => void;
  reload: () => Promise<void>;
}

/** Os membros do projeto: o modal de adicionar (conta e função) e remover. */
export function useMembrosProjeto({ id, project, allUsers, addToast, reload }: Params) {
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [memberForm, setMemberForm] = useState<FormularioMembro>({ ...EMPTY_MEMBER_FORM });
  const [savingMember, setSavingMember] = useState(false);

  const handleAddMember = async () => {
    if (!memberForm.user_id) return;
    setSavingMember(true);
    try {
      const u = allUsers.find(u => u.id === memberForm.user_id);
      await createMember({ project_id: id, user_id: memberForm.user_id, role: memberForm.role });
      await logAudit(
        'Adicionou membro ao projeto',
        `${u?.name} → ${project?.title}`,
        'project',
        id,
      );
      addToast(`${u?.name} adicionado ao projeto! ⚡`);
      setShowMemberModal(false);
      setMemberForm({ ...EMPTY_MEMBER_FORM });
      reload();
    } catch (e) {
      addToast('🔥 Fusível queimado! ' + errorText(e), 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const removeMember = async (memberId: string) => {
    await deleteMember(memberId);
    addToast('Membro removido.', 'warning');
    reload();
  };

  return {
    showMemberModal,
    openMemberModal: () => setShowMemberModal(true),
    closeMemberModal: () => setShowMemberModal(false),
    memberForm,
    setMemberForm,
    savingMember,
    handleAddMember,
    removeMember,
  };
}

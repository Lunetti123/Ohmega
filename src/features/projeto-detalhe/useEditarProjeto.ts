import { useState, type Dispatch, type SetStateAction } from 'react';
import type { ToastType } from '../../components/Toast';
import { errorText } from '../../lib/db';
import { logAudit } from '../../lib/audit';
import { updateProject, updateProjectStatus } from './api';
import type { FormularioProjeto, ProjetoDetalhado, UsuarioProjeto } from './types';
import { buildProjectFields } from './view';

interface Params {
  id: string;
  project: ProjetoDetalhado | null;
  setProject: Dispatch<SetStateAction<ProjetoDetalhado | null>>;
  allUsers: UsuarioProjeto[];
  addToast: (message: string, type?: ToastType) => void;
  reload: () => Promise<void>;
}

/** O cabeçalho do projeto: o modal de edição e o menu que troca só o status. */
export function useEditarProjeto({ id, project, setProject, allUsers, addToast, reload }: Params) {
  const [showEditProject, setShowEditProject] = useState(false);
  const [editProjectForm, setEditProjectForm] = useState<FormularioProjeto | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);

  const openEditProject = () => {
    if (!project) return;
    setEditProjectForm({ ...project });
    setShowEditProject(true);
  };

  const handleSaveProject = async () => {
    if (!editProjectForm?.title) return;
    setSavingProject(true);
    try {
      await updateProject(id, buildProjectFields(editProjectForm, allUsers));
      await logAudit('Editou projeto', editProjectForm.title, 'project', id);
      addToast('Projeto atualizado! ✅');
      setShowEditProject(false);
      reload();
    } catch (e) {
      addToast('Erro ao salvar: ' + errorText(e), 'error');
    } finally {
      setSavingProject(false);
    }
  };

  const updateStatus = async (newStatus: string) => {
    await updateProjectStatus(id, newStatus);
    setProject(p => (p ? { ...p, status: newStatus } : p));
    setEditingStatus(false);
    addToast('Status atualizado! ⚡');
  };

  return {
    showEditProject,
    closeEditProject: () => setShowEditProject(false),
    editProjectForm,
    setEditProjectForm,
    savingProject,
    editingStatus,
    toggleStatusMenu: () => setEditingStatus(p => !p),
    openEditProject,
    handleSaveProject,
    updateStatus,
  };
}

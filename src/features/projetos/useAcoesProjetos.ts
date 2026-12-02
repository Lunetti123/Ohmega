import { useState } from 'react';
import { useKeyPress } from '../../hooks/useKeyPress';
import { usePersistentState } from '../../hooks/usePersistentState';
import { logAudit } from '../../lib/audit';
import { errorText } from '../../lib/db';
import { getFirstZodError, projetoSchema, type ProjetoForm } from '../../lib/schemas';
import type { ToastType } from '../../components/Toast';
import type { Profile } from '../../types';
import { createProject, createProjectEvents, deleteProject, updateProject } from './api';
import type { ProjetoItem } from './types';
import {
  EMPTY_FORM,
  buildCloneFields,
  buildProjectEvents,
  buildProjectFields,
  formFromProject,
  getTypeCfg,
} from './view';

interface Params {
  profile: Profile;
  addToast: (message: string, type?: ToastType) => void;
  reload: () => void;
}

/**
 * Criar (em duas etapas: tipo e formulário, com rascunho salvo no navegador), editar, clonar e apagar
 * projetos. Um projeto novo com datas também cria os eventos dele na agenda.
 */
export function useAcoesProjetos({ profile, addToast, reload }: Params) {
  const [showModal, setShowModal] = useState(false);
  useKeyPress('Escape', () => setShowModal(false), showModal);
  const [formStep, setFormStep] = useState<0 | 1>(0);
  const [form, setForm, clearFormDraft] = usePersistentState('projeto_rascunho', EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<ProjetoItem | null>(null);
  const [editForm, setEditForm] = useState<ProjetoForm>({ ...EMPTY_FORM });
  const [savingEdit, setSavingEdit] = useState(false);

  const openNewModal = () => {
    clearFormDraft();
    setFormStep(0);
    setShowModal(true);
  };

  const selectType = (typeKey: string) => {
    const t = getTypeCfg(typeKey);
    setForm(prev => ({ ...prev, type: typeKey, cover_color: t.defaultColor }));
    setFormStep(1);
  };

  const handleCreate = async () => {
    const validationError = getFirstZodError(projetoSchema, form);
    if (validationError) {
      addToast(validationError);
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await createProject({
        ...buildProjectFields(form),
        created_by: profile.id,
        created_by_name: profile.name,
      });
      if (error) throw error;

      if (data) {
        const evs = buildProjectEvents(form, profile);
        if (evs.length > 0) await createProjectEvents(evs);
      }

      const ty = getTypeCfg(form.type);
      await logAudit('Criou projeto', `${ty.emoji} ${form.title}`, 'project', data?.id);
      addToast(
        form.end_date
          ? `${ty.emoji} Criado e adicionado à agenda! 📅`
          : `${ty.emoji} ${ty.label} criado com sucesso!`,
      );
      setShowModal(false);
      clearFormDraft();
      reload();
    } catch (e) {
      addToast('⚡ Curto-circuito! ' + errorText(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    await deleteProject(confirmDel);
    await logAudit('Apagou projeto', 'ID: ' + confirmDel, 'project', confirmDel);
    setConfirmDel(null);
    addToast('Registro removido.', 'warning');
    reload();
  };

  const openEdit = (proj: ProjetoItem) => {
    setEditForm(formFromProject(proj));
    setEditingProject(proj);
  };

  const handleEdit = async () => {
    if (!editingProject || !editForm.title) return;
    setSavingEdit(true);
    try {
      await updateProject(editingProject.id, buildProjectFields(editForm));
      await logAudit('Editou projeto', editForm.title, 'project', editingProject.id);
      addToast('Atualizado! ⚡');
      setEditingProject(null);
      reload();
    } catch (e) {
      addToast('Erro: ' + errorText(e), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleClone = async (proj: ProjetoItem) => {
    try {
      const { data, error } = await createProject({
        ...buildCloneFields(proj),
        created_by: profile.id,
        created_by_name: profile.name,
      });
      if (error) throw error;
      await logAudit('Clonou projeto', proj.title, 'project', data?.id);
      addToast('Clonado! 📋');
      reload();
    } catch (e) {
      addToast('Erro: ' + errorText(e), 'error');
    }
  };

  return {
    showModal,
    setShowModal,
    formStep,
    setFormStep,
    form,
    setForm,
    saving,
    confirmDel,
    setConfirmDel,
    editingProject,
    setEditingProject,
    editForm,
    setEditForm,
    savingEdit,
    openNewModal,
    selectType,
    handleCreate,
    handleDelete,
    openEdit,
    handleEdit,
    handleClone,
  };
}

import { useState, type Dispatch, type SetStateAction } from 'react';
import type { ToastType } from '../../components/Toast';
import { errorText } from '../../lib/db';
import { isEmailConfigured, sendTaskAssignedEmail } from '../../lib/email';
import {
  createTask,
  deleteTask as removeTask,
  fetchUsuarioParaAviso,
  updateTask,
  updateTaskChecklist,
  updateTaskStatus,
} from './api';
import type { FormularioTarefa, ProjetoDetalhado, TarefaProjeto, UsuarioProjeto } from './types';
import {
  EMPTY_TASK_FORM,
  buildTaskFields,
  checklistOf,
  shouldEmailAssignee,
  taskToForm,
  toggleChecklistItem as toggleItem,
} from './view';

interface Params {
  id: string;
  project: ProjetoDetalhado | null;
  profileId: string | undefined;
  allUsers: UsuarioProjeto[];
  tasks: TarefaProjeto[];
  setTasks: Dispatch<SetStateAction<TarefaProjeto[]>>;
  addToast: (message: string, type?: ToastType) => void;
  reload: () => Promise<void>;
}

/** O quadro de tarefas: o modal de criar e editar, mover entre colunas, apagar e marcar o checklist. */
export function useTarefasProjeto({
  id,
  project,
  profileId,
  allUsers,
  tasks,
  setTasks,
  addToast,
  reload,
}: Params) {
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask] = useState<TarefaProjeto | null>(null);
  const [taskForm, setTaskForm] = useState<FormularioTarefa>(EMPTY_TASK_FORM);
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [confirmDelTask, setConfirmDelTask] = useState<string | null>(null);

  const openCreateTask = () => {
    setEditTask(null);
    setTaskForm({ ...EMPTY_TASK_FORM });
    setNewChecklistItem('');
    setShowTaskModal(true);
  };

  const openEditTask = (task: TarefaProjeto) => {
    setEditTask(task);
    setTaskForm(taskToForm(task));
    setNewChecklistItem('');
    setShowTaskModal(true);
  };

  const addChecklistItem = () => {
    const text = newChecklistItem.trim();
    if (!text) return;
    setTaskForm(prev => ({
      ...prev,
      checklist: [...prev.checklist, { id: crypto.randomUUID(), text, done: false }],
    }));
    setNewChecklistItem('');
  };

  const handleSaveTask = async () => {
    if (!taskForm.title) return;
    setSavingTask(true);
    try {
      const fields = buildTaskFields(taskForm, allUsers);
      if (editTask) {
        await updateTask(editTask.id, fields);
        addToast('Tarefa atualizada! ✏️');
      } else {
        await createTask({ ...fields, project_id: id, status: 'pendente' });
        addToast('Tarefa criada! 📋');

        // Notificar por email o usuário atribuído (se tiver notif_email ativo)
        if (shouldEmailAssignee(isEmailConfigured(), taskForm.assigned_to, profileId)) {
          const { data: assignedUserData } = await fetchUsuarioParaAviso(taskForm.assigned_to);
          if (assignedUserData?.notif_email && assignedUserData.email) {
            sendTaskAssignedEmail(
              assignedUserData.email,
              assignedUserData.name || 'Membro',
              taskForm.title,
              project?.title ?? 'Projeto',
              id,
              taskForm.due_date || undefined,
            );
          }
        }
      }
      setShowTaskModal(false);
      reload();
    } catch (e) {
      addToast('⚡ Curto-circuito! ' + errorText(e), 'error');
    } finally {
      setSavingTask(false);
    }
  };

  const moveTask = async (taskId: string, newStatus: string) => {
    await updateTaskStatus(taskId, newStatus);
    reload();
  };

  const deleteTask = async () => {
    if (!confirmDelTask) return;
    await removeTask(confirmDelTask);
    setConfirmDelTask(null);
    addToast('Tarefa removida.', 'warning');
    reload();
  };

  /** Marca ou desmarca um item do checklist direto no cartão, sem recarregar o quadro. */
  const toggleChecklistItem = async (taskId: string, itemId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const checklist = toggleItem(checklistOf(task), itemId);
    await updateTaskChecklist(taskId, checklist);
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, checklist } : t)));
  };

  return {
    showTaskModal,
    closeTaskModal: () => setShowTaskModal(false),
    editTask,
    taskForm,
    setTaskForm,
    newChecklistItem,
    setNewChecklistItem,
    savingTask,
    confirmDelTask,
    setConfirmDelTask,
    openCreateTask,
    openEditTask,
    addChecklistItem,
    handleSaveTask,
    moveTask,
    deleteTask,
    toggleChecklistItem,
  };
}

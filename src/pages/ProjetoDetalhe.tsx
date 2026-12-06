import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Menu } from 'lucide-react';
import ActivityTimeline from '../components/ActivityTimeline';
import ConfirmModal from '../components/ConfirmModal';
import LoadingScreen from '../components/LoadingScreen';
import ToastContainer, { useToast } from '../components/Toast';
import { useShell } from '../components/shellState';
import { useProfile } from '../features/auth/useAuth';
import { canAdministerAnyProject, isApproved } from '../lib/permissions';
import AbaArquivos from '../features/projeto-detalhe/components/AbaArquivos';
import AbaComentarios from '../features/projeto-detalhe/components/AbaComentarios';
import AbaMembros from '../features/projeto-detalhe/components/AbaMembros';
import AbasProjeto from '../features/projeto-detalhe/components/AbasProjeto';
import CabecalhoProjeto from '../features/projeto-detalhe/components/CabecalhoProjeto';
import EditarProjetoModal from '../features/projeto-detalhe/components/EditarProjetoModal';
import MembroModal from '../features/projeto-detalhe/components/MembroModal';
import QuadroTarefas from '../features/projeto-detalhe/components/QuadroTarefas';
import TarefaModal from '../features/projeto-detalhe/components/TarefaModal';
import type { AbaProjeto } from '../features/projeto-detalhe/types';
import { useArquivosProjeto } from '../features/projeto-detalhe/useArquivosProjeto';
import { useComentariosProjeto } from '../features/projeto-detalhe/useComentariosProjeto';
import { useDadosProjeto } from '../features/projeto-detalhe/useDadosProjeto';
import { useEditarProjeto } from '../features/projeto-detalhe/useEditarProjeto';
import { useMembrosProjeto } from '../features/projeto-detalhe/useMembrosProjeto';
import { useTarefasProjeto } from '../features/projeto-detalhe/useTarefasProjeto';
import { useTempoRealProjeto } from '../features/projeto-detalhe/useTempoRealProjeto';
import { availableUsers, summarizeProject } from '../features/projeto-detalhe/view';

export default function ProjetoDetalhe() {
  const { id = '' } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const { toggleSidebar } = useShell();
  const [tab, setTab] = useState<AbaProjeto>('kanban');

  const dados = useDadosProjeto(id);
  const { loading, project, tasks, members, comments, files, allUsers, teamRoles, activities } =
    dados;
  const { setProject, setTasks, setComments, reload } = dados;
  useTempoRealProjeto({ id, profileId: profile?.id, addToast, setComments, setTasks });

  const tarefas = useTarefasProjeto({
    id,
    project,
    profileId: profile?.id,
    allUsers,
    tasks,
    setTasks,
    addToast,
    reload,
  });
  const membrosDoProjeto = useMembrosProjeto({ id, project, allUsers, addToast, reload });
  const comentarios = useComentariosProjeto({ id, profile, reload });
  const arquivos = useArquivosProjeto({ id, profile, addToast, reload });
  const edicao = useEditarProjeto({ id, project, setProject, allUsers, addToast, reload });

  const canManage = isApproved(profile?.role);

  if (loading || !project) return <LoadingScreen message="Carregando o projeto..." />;

  const isCreator = profile?.id === project.created_by || canAdministerAnyProject(profile?.role);

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <button
              onClick={toggleSidebar}
              className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => nav('/projetos')}
              className="flex items-center gap-2 text-gray-400 hover:text-ohmega-green transition text-sm active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Projetos
            </button>
          </div>

          <CabecalhoProjeto
            project={project}
            allUsers={allUsers}
            resumo={summarizeProject(project, tasks, activities)}
            tasksCount={tasks.length}
            membersCount={members.length}
            isCreator={isCreator}
            editingStatus={edicao.editingStatus}
            onToggleStatus={edicao.toggleStatusMenu}
            onPickStatus={edicao.updateStatus}
            onEdit={edicao.openEditProject}
          />

          <AbasProjeto tab={tab} onChange={setTab} />

          {tab === 'kanban' && (
            <QuadroTarefas
              tasks={tasks}
              reviewerId={project.reviewer_id}
              allUsers={allUsers}
              canManage={canManage}
              onCreate={tarefas.openCreateTask}
              onMove={tarefas.moveTask}
              onEdit={tarefas.openEditTask}
              onAskDelete={tarefas.setConfirmDelTask}
              onToggleChecklist={tarefas.toggleChecklistItem}
            />
          )}

          {tab === 'membros' && (
            <AbaMembros
              members={members}
              allUsers={allUsers}
              activities={activities}
              canManage={canManage}
              onAdd={membrosDoProjeto.openMemberModal}
              onRemove={membrosDoProjeto.removeMember}
            />
          )}

          {tab === 'arquivos' && (
            <AbaArquivos
              files={files}
              canManage={canManage}
              uploading={arquivos.uploadingFile}
              onUpload={arquivos.handleFileUpload}
              onDelete={arquivos.deleteFile}
            />
          )}

          {tab === 'diario' && (
            <ActivityTimeline
              projectId={id}
              userId={profile.id}
              userName={profile.name}
              canManage={canManage}
              allUsers={allUsers}
              members={members}
              addToast={addToast}
            />
          )}

          {tab === 'comentarios' && (
            <AbaComentarios
              comments={comments}
              allUsers={allUsers}
              text={comentarios.commentText}
              saving={comentarios.savingComment}
              onTextChange={comentarios.setCommentText}
              onSend={comentarios.handleComment}
            />
          )}
        </div>
      </main>

      <EditarProjetoModal
        open={edicao.showEditProject}
        form={edicao.editProjectForm}
        setForm={edicao.setEditProjectForm}
        allUsers={allUsers}
        saving={edicao.savingProject}
        onClose={edicao.closeEditProject}
        onSave={edicao.handleSaveProject}
      />
      <TarefaModal
        open={tarefas.showTaskModal}
        editing={!!tarefas.editTask}
        form={tarefas.taskForm}
        setForm={tarefas.setTaskForm}
        newChecklistItem={tarefas.newChecklistItem}
        setNewChecklistItem={tarefas.setNewChecklistItem}
        saving={tarefas.savingTask}
        members={members}
        allUsers={allUsers}
        teamRoles={teamRoles}
        onClose={tarefas.closeTaskModal}
        onSave={tarefas.handleSaveTask}
        onAddChecklistItem={tarefas.addChecklistItem}
      />
      <MembroModal
        open={membrosDoProjeto.showMemberModal}
        form={membrosDoProjeto.memberForm}
        setForm={membrosDoProjeto.setMemberForm}
        availableUsers={availableUsers(allUsers, members)}
        saving={membrosDoProjeto.savingMember}
        onClose={membrosDoProjeto.closeMemberModal}
        onSave={membrosDoProjeto.handleAddMember}
      />

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!tarefas.confirmDelTask}
        title="Remover Tarefa"
        message="A tarefa será removida permanentemente."
        confirmLabel="Remover"
        danger
        onConfirm={tarefas.deleteTask}
        onCancel={() => tarefas.setConfirmDelTask(null)}
      />
    </>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProfile } from '../features/auth/useAuth';
import { isApproved } from '../lib/permissions';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingScreen from '../components/LoadingScreen';
import { exportProjetosPDF } from '../features/projetos/exportar';
import { useAcoesProjetos } from '../features/projetos/useAcoesProjetos';
import { useDadosProjetos } from '../features/projetos/useDadosProjetos';
import { usePreferenciasLista } from '../features/projetos/usePreferenciasLista';
import { filterAndSortProjects } from '../features/projetos/view';
import ProjetosHeader from '../features/projetos/components/ProjetosHeader';
import ProjetosStats from '../features/projetos/components/ProjetosStats';
import ProjetosFiltros from '../features/projetos/components/ProjetosFiltros';
import ProjetosLista from '../features/projetos/components/ProjetosLista';
import NovoProjetoModal from '../features/projetos/components/NovoProjetoModal';
import EditarProjetoModal from '../features/projetos/components/EditarProjetoModal';

export default function Projetos() {
  const nav = useNavigate();
  useDocumentTitle('Projetos e Atividades');
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const { loading, projects, allUsers, taskCounts, memberCounts, reload } = useDadosProjetos();
  const { viewMode, setViewMode, sortBy, setSortBy } = usePreferenciasLista();
  const acoes = useAcoesProjetos({ profile, addToast, reload });

  const canManage = isApproved(profile.role);

  const exportPDF = () => {
    exportProjetosPDF(projects, taskCounts);
    addToast('PDF exportado! 📄');
  };

  if (loading) return <LoadingScreen message="Inicializando o lab..." />;

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          <ProjetosHeader
            canManage={canManage}
            onExportPDF={exportPDF}
            onNew={acoes.openNewModal}
          />

          <ProjetosStats
            projects={projects}
            filterType={filterType}
            onFilterTypeChange={setFilterType}
          />

          <ProjetosFiltros
            search={search}
            onSearchChange={setSearch}
            filterStatus={filterStatus}
            onFilterStatusChange={setFilterStatus}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />

          <ProjetosLista
            projects={filterAndSortProjects(
              projects,
              { search, filterStatus, filterType, sortBy },
              taskCounts,
            )}
            viewMode={viewMode}
            canManage={canManage}
            taskCounts={taskCounts}
            memberCounts={memberCounts}
            onOpen={id => nav(`/projetos/${id}`)}
            onEdit={acoes.openEdit}
            onClone={acoes.handleClone}
            onDelete={acoes.setConfirmDel}
          />
        </div>
      </main>

      {acoes.showModal && (
        <NovoProjetoModal
          step={acoes.formStep}
          onStepChange={acoes.setFormStep}
          form={acoes.form}
          onFormChange={acoes.setForm}
          users={allUsers}
          saving={acoes.saving}
          onSelectType={acoes.selectType}
          onCreate={acoes.handleCreate}
          onClose={() => acoes.setShowModal(false)}
        />
      )}

      {acoes.editingProject && (
        <EditarProjetoModal
          form={acoes.editForm}
          onFormChange={acoes.setEditForm}
          users={allUsers}
          saving={acoes.savingEdit}
          onSave={acoes.handleEdit}
          onClose={() => acoes.setEditingProject(null)}
        />
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!acoes.confirmDel}
        title="Apagar Registro"
        message="Isso apaga o projeto, tarefas, comentários e arquivos. Não dá pra desfazer!"
        confirmLabel="Apagar"
        danger
        onConfirm={acoes.handleDelete}
        onCancel={() => acoes.setConfirmDel(null)}
      />
    </>
  );
}

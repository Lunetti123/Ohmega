import { useState } from 'react';
import { Search } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProfile } from '../features/auth/useAuth';
import { isApproved } from '../lib/permissions';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingScreen from '../components/LoadingScreen';
import AlmoxarifadoImportModal from '../components/AlmoxarifadoImportModal';
import { exportInventarioCSV, exportInventarioPDF } from '../features/almoxarifado/exportar';
import { useAcoesAlmoxarifado } from '../features/almoxarifado/useAcoesAlmoxarifado';
import { useItensEstoque } from '../features/almoxarifado/useItensEstoque';
import { filterItems, getLowStockItems } from '../features/almoxarifado/view';
import AlmoxarifadoHeader from '../features/almoxarifado/components/AlmoxarifadoHeader';
import EstadoStats from '../features/almoxarifado/components/EstadoStats';
import EstoqueBaixo from '../features/almoxarifado/components/EstoqueBaixo';
import ItensGrid from '../features/almoxarifado/components/ItensGrid';
import ItemModal from '../features/almoxarifado/components/ItemModal';

export default function Almoxarifado() {
  useDocumentTitle('Almoxarifado');
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const [search, setSearch] = useState('');
  const [filterState, setFilterState] = useState('all');
  const [showImportModal, setShowImportModal] = useState(false);

  const { loading, items, setItems, reload } = useItensEstoque();
  const acoes = useAcoesAlmoxarifado({ profile, items, setItems, reload, addToast });

  const canManage = isApproved(profile.role);

  const exportCSV = () => {
    exportInventarioCSV(items);
    addToast('Inventário exportado! 📊');
  };

  const exportPDF = () => {
    exportInventarioPDF(items);
    addToast('PDF exportado! 📄');
  };

  if (loading) return <LoadingScreen message="Verificando o estoque de elétrons..." />;

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-5xl mx-auto p-4 md:p-8">
          <AlmoxarifadoHeader
            canManage={canManage}
            onExportCSV={exportCSV}
            onExportPDF={exportPDF}
            onImport={() => setShowImportModal(true)}
            onAdd={acoes.openNew}
          />

          <EstadoStats items={items} filterState={filterState} onFilterChange={setFilterState} />

          <EstoqueBaixo items={getLowStockItems(items)} />

          {/* Busca */}
          <div className="flex gap-4 mb-6 animate-fade-in-up flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por nome, descrição ou localização..."
                className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-3 text-sm focus:border-ohmega-green outline-none transition"
              />
            </div>
          </div>

          <ItensGrid
            items={filterItems(items, search, filterState)}
            canManage={canManage}
            currentUserId={profile.id}
            onLoan={acoes.handleLoan}
            onEdit={acoes.openEdit}
            onDelete={acoes.setConfirmDel}
          />
        </div>
      </main>

      {acoes.showModal && (
        <ItemModal
          editing={!!acoes.editItem}
          form={acoes.form}
          setForm={acoes.setForm}
          saving={acoes.saving}
          onSubmit={acoes.handleSave}
          onClose={acoes.closeModal}
          onPhotoUpload={acoes.handlePhotoUpload}
        />
      )}

      {showImportModal && (
        <AlmoxarifadoImportModal
          onClose={() => setShowImportModal(false)}
          onImported={reload}
          addToast={addToast}
        />
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!acoes.confirmDel}
        title="Remover Item"
        message="O item será removido permanentemente do almoxarifado. Confirma?"
        confirmLabel="Remover"
        danger
        onConfirm={acoes.handleDelete}
        onCancel={() => acoes.setConfirmDel(null)}
      />
    </>
  );
}

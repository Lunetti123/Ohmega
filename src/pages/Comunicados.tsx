import { useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProfile } from '../features/auth/useAuth';
import { canManageAnnouncements, isApproved } from '../lib/permissions';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingScreen from '../components/LoadingScreen';
import { useAcoesComunicados } from '../features/comunicados/useAcoesComunicados';
import { useLeituraComunicados } from '../features/comunicados/useLeituraComunicados';
import { useListaComunicados } from '../features/comunicados/useListaComunicados';
import { countUnread, filterComunicados } from '../features/comunicados/view';
import ComunicadosHeader from '../features/comunicados/components/ComunicadosHeader';
import ComunicadosFiltros from '../features/comunicados/components/ComunicadosFiltros';
import ComunicadosLista from '../features/comunicados/components/ComunicadosLista';
import NovoComunicadoModal from '../features/comunicados/components/NovoComunicadoModal';

export default function Comunicados() {
  useDocumentTitle('Comunicados');
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [showOnlyUnread, setShowOnlyUnread] = useState(false);

  const { loading, items, hasMore, loadingMore, loadMore, reload } = useListaComunicados();
  const { readIds, handleMarkRead } = useLeituraComunicados(items);
  const acoes = useAcoesComunicados({ profile, addToast, reload });

  const canManage = canManageAnnouncements(profile.role);
  const canCreate = isApproved(profile.role);

  const filtered = filterComunicados(items, { filterType, search, showOnlyUnread }, readIds);
  const unreadCount = countUnread(items, readIds);

  if (loading) return <LoadingScreen message="Sintonizando o canal..." />;

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-4xl mx-auto p-4 md:p-8">
          <ComunicadosHeader
            unreadCount={unreadCount}
            canCreate={canCreate}
            onNew={() => acoes.setShowModal(true)}
          />

          <ComunicadosFiltros
            items={items}
            search={search}
            onSearchChange={setSearch}
            filterType={filterType}
            onFilterTypeChange={setFilterType}
            unreadCount={unreadCount}
            showOnlyUnread={showOnlyUnread}
            onToggleUnread={() => setShowOnlyUnread(p => !p)}
          />

          <ComunicadosLista
            items={filtered}
            search={search}
            showOnlyUnread={showOnlyUnread}
            canCreate={canCreate}
            canManage={canManage}
            currentUserId={profile.id}
            readIds={readIds}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onLoadMore={loadMore}
            onMarkRead={handleMarkRead}
            onTogglePin={acoes.togglePin}
            onDelete={acoes.setConfirmDel}
          />
        </div>
      </main>

      {acoes.showModal && (
        <NovoComunicadoModal
          form={acoes.form}
          onChange={acoes.setForm}
          canManage={canManage}
          saving={acoes.saving}
          onSubmit={acoes.handleCreate}
          onClose={() => acoes.setShowModal(false)}
        />
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!acoes.confirmDel}
        title="Remover Comunicado"
        message="Tem certeza? O comunicado será removido permanentemente."
        confirmLabel="Remover"
        danger
        onConfirm={acoes.handleDelete}
        onCancel={() => acoes.setConfirmDel(null)}
      />
    </>
  );
}

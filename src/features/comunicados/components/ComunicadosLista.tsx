import { Megaphone } from 'lucide-react';
import type { Comunicado } from '../types';
import ComunicadoCard from './ComunicadoCard';

interface ComunicadosListaProps {
  /** Comunicados já filtrados. */
  items: Comunicado[];
  search: string;
  showOnlyUnread: boolean;
  canCreate: boolean;
  canManage: boolean;
  currentUserId: string;
  readIds: ReadonlySet<string>;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onMarkRead: (id: string) => void;
  onTogglePin: (item: Comunicado) => void;
  onDelete: (id: string) => void;
}

/** Os cartões, o aviso de lista vazia e o botão "Carregar mais". */
export default function ComunicadosLista({
  items,
  search,
  showOnlyUnread,
  canCreate,
  canManage,
  currentUserId,
  readIds,
  hasMore,
  loadingMore,
  onLoadMore,
  onMarkRead,
  onTogglePin,
  onDelete,
}: ComunicadosListaProps) {
  return (
    <>
      {/* Lista vazia */}
      {items.length === 0 && (
        <div className="text-center py-20 animate-fade-in-up">
          <Megaphone className="w-16 h-16 text-gray-700 mx-auto mb-4" />
          <p className="text-gray-500 text-lg font-bold">
            {search
              ? 'Nenhum resultado encontrado'
              : showOnlyUnread
                ? 'Você leu todos os comunicados!'
                : 'Nenhum comunicado ainda'}
          </p>
          <p className="text-gray-600 text-sm mt-1">
            {search
              ? `Sem resultados para "${search}"`
              : canCreate
                ? 'Clique em "Novo Comunicado" para publicar algo.'
                : 'Os admins ainda não publicaram nada. Calma lá!'}
          </p>
        </div>
      )}

      <div className="space-y-4" id="comunicados-list">
        {items.map((item, idx) => (
          <ComunicadoCard
            key={item.id}
            item={item}
            index={idx}
            isUnread={!readIds.has(item.id)}
            canManage={canManage}
            canDelete={canManage || item.created_by === currentUserId}
            onMarkRead={() => onMarkRead(item.id)}
            onTogglePin={() => onTogglePin(item)}
            onDelete={() => onDelete(item.id)}
          />
        ))}
      </div>

      {/* Carregar mais */}
      {hasMore && (
        <div className="flex justify-center py-4">
          <button
            onClick={onLoadMore}
            disabled={loadingMore}
            className="px-6 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 hover:bg-gray-800 transition text-sm font-medium disabled:opacity-50"
          >
            {loadingMore ? 'Carregando...' : 'Carregar mais'}
          </button>
        </div>
      )}
    </>
  );
}

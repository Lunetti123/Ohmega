import { Archive } from 'lucide-react';
import type { AcaoEmprestimo, ItemEstoque } from '../types';
import ItemCard from './ItemCard';

interface ItensGridProps {
  /** Itens já filtrados. */
  items: ItemEstoque[];
  canManage: boolean;
  currentUserId: string;
  onLoan: (item: ItemEstoque, action: AcaoEmprestimo) => void;
  onEdit: (item: ItemEstoque) => void;
  onDelete: (id: string) => void;
}

/** Os cartões dos itens, ou o aviso de almoxarifado vazio. */
export default function ItensGrid({
  items,
  canManage,
  currentUserId,
  onLoan,
  onEdit,
  onDelete,
}: ItensGridProps) {
  return (
    <>
      {items.length === 0 && (
        <div className="text-center py-20 animate-fade-in-up">
          <Archive className="w-16 h-16 text-gray-700 mx-auto mb-4" />
          <p className="text-gray-500 text-lg font-bold">Almoxarifado vazio</p>
          <p className="text-gray-600 text-sm mt-1">
            {canManage
              ? 'Adicione o primeiro item clicando em "Adicionar Item".'
              : 'Nenhum item cadastrado ainda.'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, idx) => (
          <ItemCard
            key={item.id}
            item={item}
            index={idx}
            canManage={canManage}
            currentUserId={currentUserId}
            onLoan={action => onLoan(item, action)}
            onEdit={() => onEdit(item)}
            onDelete={() => onDelete(item.id)}
          />
        ))}
      </div>
    </>
  );
}

import { AlertTriangle, Edit2, Hand, HandHeart, Hash, MapPin, Trash2 } from 'lucide-react';
import type { AcaoEmprestimo, ItemEstoque } from '../types';
import { getQuantityColor, getStateCfg } from '../view';

interface ItemCardProps {
  item: ItemEstoque;
  /** Posição na lista, para o atraso da animação de entrada. */
  index: number;
  /** Quem tem conta aprovada pega, devolve, edita e apaga. */
  canManage: boolean;
  currentUserId: string;
  onLoan: (action: AcaoEmprestimo) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ItemCard({
  item,
  index: idx,
  canManage,
  currentUserId,
  onLoan,
  onEdit,
  onDelete,
}: ItemCardProps) {
  const state = getStateCfg(item.state);
  const qtyColor = getQuantityColor(item.quantity);
  return (
    <div
      className={`bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl hover:border-gray-700 transition-all hover:scale-[1.01] animate-fade-in-up flex flex-col gap-3`}
      style={{ animationDelay: `${idx * 0.04}s` }}
    >
      <div className="flex gap-4 items-start">
        {item.photo_url && (
          <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-800 flex-shrink-0 bg-black">
            <img
              src={item.photo_url}
              alt={item.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        )}
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex justify-between items-start">
            <h3 className="font-extrabold text-base text-white truncate mr-2">{item.name}</h3>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${state.bg} border ${state.border} ${state.color}`}
            >
              {state.label}
            </span>
          </div>
          {item.description && (
            <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{item.description}</p>
          )}
        </div>
      </div>

      <div className="flex gap-4 text-xs text-gray-500 flex-wrap">
        <span className={`flex items-center gap-1 font-bold ${qtyColor}`}>
          <Hash className="w-3 h-3" />
          Qtd: {item.quantity}
          {item.quantity === 0 && <AlertTriangle className="w-3 h-3 text-red-400 ml-0.5" />}
        </span>
        {item.location && (
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {item.location}
          </span>
        )}
      </div>

      {canManage && (
        <div className="flex gap-2 mt-2 pt-3 border-t border-gray-800">
          {item.state === 'disponivel' && item.quantity > 0 && (
            <button
              onClick={() => onLoan('emprestar')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/25 text-xs font-bold hover:bg-purple-500/20 transition-all active:scale-95"
            >
              <Hand className="w-4 h-4" />
              Pegar
            </button>
          )}
          {item.state === 'em_uso' && item.borrowed_by === currentUserId && (
            <button
              onClick={() => onLoan('devolver')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-green-500/10 text-green-400 border border-green-500/25 text-xs font-bold hover:bg-green-500/20 transition-all active:scale-95"
            >
              <HandHeart className="w-4 h-4" />
              Devolver
            </button>
          )}

          <button
            onClick={onEdit}
            className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/25 text-xs font-bold hover:bg-blue-500/20 transition-all active:scale-95"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-red-500/10 text-red-400 border border-red-500/25 text-xs font-bold hover:bg-red-500/20 transition-all active:scale-95"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

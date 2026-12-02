import { AlertTriangle } from 'lucide-react';
import type { ItemEstoque } from '../types';

/** Aviso dos itens disponíveis com poucas unidades. Não aparece quando não há nenhum. */
export default function EstoqueBaixo({ items }: { items: ItemEstoque[] }) {
  if (items.length === 0) return null;
  return (
    <div className="bg-yellow-500/5 border border-yellow-500/25 rounded-2xl p-4 mb-6 animate-fade-in-up">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-yellow-400" />
        <h4 className="font-bold text-yellow-400 text-sm">
          Estoque baixo ({items.length} {items.length === 1 ? 'item' : 'itens'})
        </h4>
      </div>
      <div className="flex gap-2 flex-wrap">
        {items.map(item => (
          <span
            key={item.id}
            className="text-xs bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 px-2.5 py-1 rounded-lg font-bold"
          >
            {item.name} ({item.quantity} restante{item.quantity !== 1 ? 's' : ''})
          </span>
        ))}
      </div>
    </div>
  );
}

import type { ItemEstoque } from '../types';
import { countByState } from '../view';

interface EstadoStatsProps {
  items: ItemEstoque[];
  filterState: string;
  onFilterChange: (state: string) => void;
}

/** Um quadro por estado, com a contagem. Clicar filtra a lista; clicar de novo tira o filtro. */
export default function EstadoStats({ items, filterState, onFilterChange }: EstadoStatsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8 animate-fade-in-up">
      {countByState(items).map(s => (
        <div
          key={s.key}
          onClick={() => onFilterChange(filterState === s.key ? 'all' : s.key)}
          className={`${s.bg} border ${s.border} rounded-2xl p-4 text-center cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all ${filterState === s.key ? 'ring-2 ring-offset-1 ring-offset-[#121212]' : ''}`}
        >
          <p className={`text-2xl font-extrabold ${s.color}`}>{s.count}</p>
          <p className="text-xs text-gray-400 font-bold uppercase mt-1">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

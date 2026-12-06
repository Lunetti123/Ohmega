import { CATS } from '../eventos';
import { PRIORITIES, STATUSES } from '../view';

interface AgendaFiltrosProps {
  filterType: string;
  onFilterTypeChange: (value: string) => void;
  filterStatus: string;
  onFilterStatusChange: (value: string) => void;
  filterPriority: string;
  onFilterPriorityChange: (value: string) => void;
  onClear: () => void;
}

/** Barra de filtros por tipo, status e prioridade. */
export default function AgendaFiltros({
  filterType,
  onFilterTypeChange,
  filterStatus,
  onFilterStatusChange,
  filterPriority,
  onFilterPriorityChange,
  onClear,
}: AgendaFiltrosProps) {
  return (
    <div className="mb-6 bg-[#161616] border border-gray-800 rounded-2xl p-4 flex gap-4 flex-wrap items-center animate-fade-in-up">
      <select
        value={filterType}
        onChange={e => onFilterTypeChange(e.target.value)}
        className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition"
      >
        <option value="all">Todos os tipos</option>
        {CATS.map(c => (
          <option key={c.key} value={c.key}>
            {c.emoji} {c.label}
          </option>
        ))}
      </select>
      <select
        value={filterStatus}
        onChange={e => onFilterStatusChange(e.target.value)}
        className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition"
      >
        <option value="all">Todos os status</option>
        {STATUSES.map(s => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <select
        value={filterPriority}
        onChange={e => onFilterPriorityChange(e.target.value)}
        className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition"
      >
        <option value="all">Todas prioridades</option>
        {PRIORITIES.map(p => (
          <option key={p.key} value={p.key}>
            {p.label}
          </option>
        ))}
      </select>
      <button
        onClick={onClear}
        className="text-xs text-gray-500 hover:text-white transition px-2 py-1 rounded"
      >
        Limpar
      </button>
    </div>
  );
}

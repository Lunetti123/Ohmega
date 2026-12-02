import { LayoutGrid, List, Search } from 'lucide-react';
import type { ModoLista } from '../types';
import { STATUSES } from '../view';

interface ProjetosFiltrosProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterStatus: string;
  onFilterStatusChange: (value: string) => void;
  sortBy: string;
  onSortByChange: (value: string) => void;
  viewMode: ModoLista;
  onViewModeChange: (mode: ModoLista) => void;
}

/** Busca, filtro por status, ordem e o botão de alternar entre cartões e linhas. */
export default function ProjetosFiltros({
  search,
  onSearchChange,
  filterStatus,
  onFilterStatusChange,
  sortBy,
  onSortByChange,
  viewMode,
  onViewModeChange,
}: ProjetosFiltrosProps) {
  return (
    <div className="flex gap-3 mb-6 flex-wrap animate-fade-in-up">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          placeholder="Buscar..."
          className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition"
        />
      </div>
      <select
        value={filterStatus}
        onChange={e => onFilterStatusChange(e.target.value)}
        className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer"
      >
        <option value="all">Todos os status</option>
        {STATUSES.map(s => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <select
        value={sortBy}
        onChange={e => onSortByChange(e.target.value)}
        className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer"
      >
        <option value="recent">Mais recentes</option>
        <option value="name">Nome A→Z</option>
        <option value="priority">Prioridade</option>
        <option value="progress">Progresso</option>
      </select>
      <div className="flex bg-[#161616] border border-gray-700 rounded-xl overflow-hidden">
        <button
          onClick={() => onViewModeChange('grid')}
          className={`px-3 py-2.5 transition ${viewMode === 'grid' ? 'bg-ohmega-green/15 text-ohmega-green' : 'text-gray-500 hover:text-white'}`}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
        <button
          onClick={() => onViewModeChange('list')}
          className={`px-3 py-2.5 transition ${viewMode === 'list' ? 'bg-ohmega-green/15 text-ohmega-green' : 'text-gray-500 hover:text-white'}`}
        >
          <List className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

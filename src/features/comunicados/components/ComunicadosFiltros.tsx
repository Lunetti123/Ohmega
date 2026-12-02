import { Bell, Search, X } from 'lucide-react';
import type { Comunicado } from '../types';
import { TYPES } from '../view';

interface ComunicadosFiltrosProps {
  /** Todos os comunicados carregados, para os números ao lado de cada tipo. */
  items: Comunicado[];
  search: string;
  onSearchChange: (value: string) => void;
  filterType: string;
  onFilterTypeChange: (type: string) => void;
  unreadCount: number;
  showOnlyUnread: boolean;
  onToggleUnread: () => void;
}

/** Barra de busca e filtros por tipo e por não lidos. */
export default function ComunicadosFiltros({
  items,
  search,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  unreadCount,
  showOnlyUnread,
  onToggleUnread,
}: ComunicadosFiltrosProps) {
  return (
    <div className="space-y-3 mb-6 animate-fade-in-up">
      {/* Busca */}
      <div className="relative">
        <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={e => onSearchChange(e.target.value)}
          placeholder="Buscar comunicados por título, conteúdo ou autor..."
          className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-ohmega-green outline-none transition"
        />
        {search && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => onFilterTypeChange('all')}
          className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${filterType === 'all' ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
        >
          Todos ({items.length})
        </button>
        {TYPES.map(t => (
          <button
            key={t.key}
            onClick={() => onFilterTypeChange(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${filterType === t.key ? `${t.text} ${t.bg} ${t.border}` : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
          >
            {t.label} ({items.filter(i => i.type === t.key).length})
          </button>
        ))}
        {unreadCount > 0 && (
          <button
            onClick={onToggleUnread}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${showOnlyUnread ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
          >
            <Bell className="w-3.5 h-3.5" />
            Não lidos ({unreadCount})
          </button>
        )}
      </div>
    </div>
  );
}

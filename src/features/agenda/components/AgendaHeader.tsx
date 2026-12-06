import { Calendar as CalendarIcon, Filter, FolderKanban, List, Plus } from 'lucide-react';
import SidebarToggle from '../../../components/SidebarToggle';

export type ModoAgenda = 'calendar' | 'list';

interface AgendaHeaderProps {
  viewMode: ModoAgenda;
  onViewModeChange: (mode: ModoAgenda) => void;
  showProjects: boolean;
  onToggleProjects: () => void;
  /** Quantos projetos com prazo existem (aparece ao lado do botão). */
  projectsCount: number;
  showFilters: boolean;
  onToggleFilters: () => void;
  onNewEvent: () => void;
}

/** Título e os botões do topo: calendário ou lista, prazos de projetos, filtros e novo evento. */
export default function AgendaHeader({
  viewMode,
  onViewModeChange,
  showProjects,
  onToggleProjects,
  projectsCount,
  showFilters,
  onToggleFilters,
  onNewEvent,
}: AgendaHeaderProps) {
  return (
    <div className="mb-6 flex justify-between items-start md:items-center flex-wrap gap-4 animate-fade-in-up">
      <div className="flex items-start gap-3">
        <SidebarToggle />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Agenda Oficial 📅</h1>
          <p className="text-gray-400 mt-1 text-sm">
            Organize reuniões, prazos e entregas. Na fé e na organização! ⚡
          </p>
        </div>
      </div>
      <div className="flex gap-2 md:gap-3 flex-wrap">
        {/* Toggle de visualização */}
        <div className="flex bg-[#161616] border border-gray-700 rounded-xl overflow-hidden">
          <button
            onClick={() => onViewModeChange('calendar')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold transition-all ${viewMode === 'calendar' ? 'bg-ohmega-green/10 text-ohmega-green' : 'text-gray-400 hover:text-white'}`}
          >
            <CalendarIcon className="w-4 h-4" />
            Calendário
          </button>
          <button
            onClick={() => onViewModeChange('list')}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold transition-all ${viewMode === 'list' ? 'bg-ohmega-green/10 text-ohmega-green' : 'text-gray-400 hover:text-white'}`}
          >
            <List className="w-4 h-4" />
            Lista
          </button>
        </div>
        <button
          onClick={onToggleProjects}
          title="Mostrar/ocultar prazos de projetos"
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold border transition-all active:scale-95 ${showProjects ? 'bg-orange-500/10 text-orange-400 border-orange-500/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
        >
          <FolderKanban className="w-4 h-4" />
          Projetos {projectsCount > 0 && `(${projectsCount})`}
        </button>
        <button
          onClick={onToggleFilters}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold border transition-all active:scale-95 ${showFilters ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'bg-[#161616] border-gray-700 text-gray-400 hover:text-white'}`}
        >
          <Filter className="w-4 h-4" />
          Filtros
        </button>
        <button
          onClick={onNewEvent}
          className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] hover:scale-105 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          Novo Evento
        </button>
      </div>
    </div>
  );
}

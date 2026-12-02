import { Megaphone, Plus } from 'lucide-react';
import SidebarToggle from '../../../components/SidebarToggle';

interface ComunicadosHeaderProps {
  unreadCount: number;
  canCreate: boolean;
  onNew: () => void;
}

export default function ComunicadosHeader({
  unreadCount,
  canCreate,
  onNew,
}: ComunicadosHeaderProps) {
  return (
    <div className="flex justify-between items-start md:items-end mb-6 md:mb-8 animate-fade-in-up flex-wrap gap-4">
      <div className="flex items-start gap-3">
        <SidebarToggle />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3 flex-wrap">
            <div className="w-10 h-10 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center">
              <Megaphone className="w-5 h-5 text-ohmega-green" />
            </div>
            Comunicados
            {unreadCount > 0 && (
              <span className="text-sm font-bold bg-red-500 text-white px-2.5 py-0.5 rounded-full animate-pulse">
                {unreadCount} novo{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </h1>
          <p className="text-gray-400 mt-1 text-sm">
            Avisos, informes e urgências da equipe. Fique por dentro! 📣
          </p>
        </div>
      </div>
      {canCreate && (
        <button
          onClick={onNew}
          className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] hover:scale-105 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          Novo Comunicado
        </button>
      )}
    </div>
  );
}

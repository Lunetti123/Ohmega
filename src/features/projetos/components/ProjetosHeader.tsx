import { FileText, FolderKanban, Plus } from 'lucide-react';
import SidebarToggle from '../../../components/SidebarToggle';

interface ProjetosHeaderProps {
  /** Quem tem conta aprovada pode criar registros. */
  canManage: boolean;
  onExportPDF: () => void;
  onNew: () => void;
}

export default function ProjetosHeader({ canManage, onExportPDF, onNew }: ProjetosHeaderProps) {
  return (
    <div className="flex justify-between items-start mb-6 md:mb-8 animate-fade-in-up flex-wrap gap-4">
      <div className="flex items-start gap-3">
        <SidebarToggle />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
              <FolderKanban className="w-4 h-4 md:w-5 md:h-5 text-ohmega-green" />
            </div>
            Projetos e Atividades
          </h1>
          <p className="text-gray-400 mt-1 text-sm">
            Projetos, pesquisas, atividades e competições da equipe. 🔋
          </p>
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={onExportPDF}
          aria-label="Exportar PDF"
          className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95"
        >
          <FileText className="w-4 h-4" />
          Exportar PDF
        </button>
        {canManage && (
          <button
            onClick={onNew}
            className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 md:px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] hover:scale-105 active:scale-95 transition-all text-sm"
          >
            <Plus className="w-4 h-4" />
            Novo Registro
          </button>
        )}
      </div>
    </div>
  );
}

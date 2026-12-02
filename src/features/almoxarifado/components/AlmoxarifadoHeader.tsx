import { Archive, Download, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import SidebarToggle from '../../../components/SidebarToggle';

interface AlmoxarifadoHeaderProps {
  /** Quem tem conta aprovada pode importar e adicionar itens. */
  canManage: boolean;
  onExportCSV: () => void;
  onExportPDF: () => void;
  onImport: () => void;
  onAdd: () => void;
}

export default function AlmoxarifadoHeader({
  canManage,
  onExportCSV,
  onExportPDF,
  onImport,
  onAdd,
}: AlmoxarifadoHeaderProps) {
  return (
    <div className="flex justify-between items-start md:items-end mb-6 md:mb-8 animate-fade-in-up flex-wrap gap-4">
      <div className="flex items-start gap-3">
        <SidebarToggle />
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
            <Archive className="w-6 h-6 md:w-8 md:h-8 text-ohmega-green flex-shrink-0" />
            Almoxarifado
          </h1>
          <p className="text-gray-400 mt-1 text-sm">
            Peças, ferramentas e materiais do lab. Controle o que tem e onde tá. 🔧
          </p>
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={onExportCSV}
          aria-label="Exportar CSV"
          className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
        <button
          onClick={onExportPDF}
          aria-label="Exportar PDF"
          className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95"
        >
          <FileText className="w-4 h-4" />
          Exportar PDF
        </button>
        {canManage && (
          <>
            <button
              onClick={onImport}
              aria-label="Importar Planilha"
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 text-white px-4 py-2.5 rounded-xl font-bold hover:border-purple-400/50 transition-all text-sm active:scale-95"
            >
              <FileSpreadsheet className="w-4 h-4 text-ohmega-green" />
              Importar Planilha
            </button>
            <button
              onClick={onAdd}
              aria-label="Adicionar Item"
              className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 transition-all text-sm shadow-xl hover:shadow-ohmega-green/20 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              Adicionar Item
            </button>
          </>
        )}
      </div>
    </div>
  );
}

import type { ProjetoItem } from '../types';
import { TYPES } from '../view';

interface ProjetosStatsProps {
  projects: ProjetoItem[];
  filterType: string;
  onFilterTypeChange: (type: string) => void;
}

/** Um quadro por tipo (clicar filtra, clicar de novo tira o filtro) e os totais por status. */
export default function ProjetosStats({
  projects,
  filterType,
  onFilterTypeChange,
}: ProjetosStatsProps) {
  const typeCounts = TYPES.map(t => ({
    ...t,
    count: projects.filter(p => p.type === t.key).length,
  }));

  return (
    <>
      {/* Stats por tipo — clicável para filtrar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6 animate-fade-in-up">
        {typeCounts.map(t => (
          <button
            key={t.key}
            onClick={() => onFilterTypeChange(filterType === t.key ? 'all' : t.key)}
            className="border rounded-2xl p-4 flex items-center gap-3 hover:scale-[1.02] transition-all text-left"
            style={{
              backgroundColor: t.color + (filterType === t.key ? '20' : '10'),
              borderColor: filterType === t.key ? t.color : t.color + '30',
              boxShadow: filterType === t.key ? `0 0 12px ${t.color}30` : 'none',
            }}
          >
            <span className="text-2xl flex-shrink-0">{t.emoji}</span>
            <div>
              <p className="text-xl font-extrabold" style={{ color: t.color }}>
                {t.count}
              </p>
              <p className="text-[10px] uppercase tracking-wider font-bold text-gray-500">
                {t.label}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Mini stats por status */}
      <div className="flex gap-3 mb-6 flex-wrap">
        {[
          { label: 'Total', value: projects.length, color: 'text-white' },
          {
            label: 'Ativos',
            value: projects.filter(p => p.status === 'ativo').length,
            color: 'text-ohmega-green',
          },
          {
            label: 'Concluídos',
            value: projects.filter(p => p.status === 'concluido').length,
            color: 'text-blue-400',
          },
          {
            label: 'Pausados',
            value: projects.filter(p => p.status === 'pausado').length,
            color: 'text-yellow-400',
          },
        ].map(s => (
          <div
            key={s.label}
            className="bg-[#161616] border border-gray-800 rounded-xl px-4 py-2 flex items-center gap-2"
          >
            <span className={`text-lg font-extrabold ${s.color}`}>{s.value}</span>
            <span className="text-xs text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

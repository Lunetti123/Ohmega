import type { MembrosStats as Stats } from '../view';

/** Os quatro contadores do topo: contas, membros ativos, contas aguardando e equipes. */
export default function MembrosStats({ stats }: { stats: Stats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-fade-in-up">
      {[
        {
          label: 'Total de contas',
          value: stats.total,
          color: 'text-white',
          bg: 'bg-gray-500/10 border-gray-700/50',
        },
        {
          label: 'Membros ativos',
          value: stats.active,
          color: 'text-ohmega-green',
          bg: 'bg-ohmega-green/10 border-ohmega-green/20',
        },
        {
          label: 'Aguardando acesso',
          value: stats.pending,
          color: stats.pending > 0 ? 'text-yellow-400' : 'text-gray-500',
          bg: 'bg-yellow-500/10 border-yellow-500/20',
        },
        {
          label: 'Equipes',
          value: stats.teams,
          color: 'text-blue-400',
          bg: 'bg-blue-500/10 border-blue-500/20',
        },
      ].map(s => (
        <div
          key={s.label}
          className={`border rounded-2xl p-4 text-center hover:scale-[1.02] transition-all ${s.bg}`}
        >
          <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
          <p className="text-xs text-gray-500 font-bold uppercase mt-1 tracking-wider">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

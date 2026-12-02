import type { ReactNode } from 'react';
import { AlertCircle, Calendar as CalendarIcon, Clock, FolderKanban } from 'lucide-react';

interface MetricasDashboardProps {
  eventsThisMonth: number;
  upcomingCount: number;
  overdueEvents: number;
  activeProjectCount: number;
}

/** Os quatro números do topo do painel. */
export default function MetricasDashboard({
  eventsThisMonth,
  upcomingCount,
  overdueEvents,
  activeProjectCount,
}: MetricasDashboardProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children animate-fade-in-up">
      <MetricCard
        label="Eventos este mês"
        value={eventsThisMonth}
        icon={<CalendarIcon className="w-5 h-5 text-blue-400" />}
        iconBg="bg-blue-500/10 border-blue-500/20"
        color="text-blue-400"
      />
      <MetricCard
        label="Próximos eventos"
        value={upcomingCount}
        icon={<Clock className="w-5 h-5 text-purple-400" />}
        iconBg="bg-purple-500/10 border-purple-500/20"
        color="text-purple-400"
      />
      <MetricCard
        label="Atrasados"
        value={overdueEvents}
        icon={<AlertCircle className="w-5 h-5 text-red-400" />}
        iconBg="bg-red-500/10 border-red-500/20"
        color={overdueEvents > 0 ? 'text-red-400' : 'text-gray-400'}
        alert={overdueEvents > 0}
        tooltip="Eventos da agenda com data passada que ainda não foram concluídos ou cancelados."
      />
      <MetricCard
        label="Projetos ativos"
        value={activeProjectCount}
        icon={<FolderKanban className="w-5 h-5 text-purple-400" />}
        iconBg="bg-purple-500/10 border-purple-500/20"
        color="text-purple-400"
      />
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  iconBg: string;
  color: string;
  alert?: boolean;
  tooltip?: string;
}

function MetricCard({
  label,
  value,
  icon,
  iconBg,
  color,
  alert = false,
  tooltip,
}: MetricCardProps) {
  return (
    <div
      className={`relative group bg-[#161616] border rounded-2xl p-5 shadow-xl flex items-center gap-4 hover:border-gray-700 transition-all hover:scale-[1.02] animate-fade-in-up ${alert ? 'border-red-500/25' : 'border-gray-800'}`}
    >
      <div className={`p-3 rounded-xl border flex-shrink-0 ${iconBg}`}>{icon}</div>
      <div className="min-w-0">
        <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">{label}</p>
        <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
      </div>
      {tooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-[#0e0e0e] border border-gray-700 rounded-xl text-xs text-gray-300 w-56 text-center shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 leading-relaxed">
          {tooltip}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-700" />
        </div>
      )}
    </div>
  );
}

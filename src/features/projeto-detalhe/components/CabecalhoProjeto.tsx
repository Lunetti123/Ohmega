import {
  Calendar,
  CheckSquare,
  ChevronDown,
  Clock,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ProjetoDetalhado, UsuarioProjeto } from '../types';
import {
  PROJ_STATUSES,
  deadlineLabel,
  deadlineTone,
  hoursProgress,
  statusDotColor,
  type ResumoProjeto,
} from '../view';

const DEADLINE_CLASSES = {
  late: 'bg-red-500/10 text-red-400 border border-red-500/20',
  soon: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  ok: 'bg-gray-800 text-gray-400 border border-gray-700',
};

interface Props {
  project: ProjetoDetalhado;
  allUsers: UsuarioProjeto[];
  resumo: ResumoProjeto;
  tasksCount: number;
  membersCount: number;
  isCreator: boolean;
  editingStatus: boolean;
  onToggleStatus: () => void;
  onPickStatus: (status: string) => void;
  onEdit: () => void;
}

/** O cartão do topo: título, datas, horas, prazo, o menu de status e o resumo do andamento. */
export default function CabecalhoProjeto({
  project,
  allUsers,
  resumo,
  tasksCount,
  membersCount,
  isCreator,
  editingStatus,
  onToggleStatus,
  onPickStatus,
  onEdit,
}: Props) {
  const {
    completedTasks,
    pct,
    inProgress,
    totalComputedHours,
    totalEstimatedHours,
    daysRemaining,
  } = resumo;

  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden shadow-xl mb-6 animate-fade-in-up">
      <div className="h-2" style={{ backgroundColor: project.cover_color ?? '#00FFA3' }} />
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-extrabold text-white tracking-tight leading-tight">
              {project.title}
            </h1>
            {project.description && (
              <p className="text-gray-400 mt-2 text-sm leading-relaxed max-w-2xl">
                {project.description}
              </p>
            )}
            <div className="flex gap-3 mt-3 flex-wrap text-xs text-gray-500">
              <span className="text-gray-600 font-medium">
                por{' '}
                {allUsers.find(u => u.id === project.created_by)?.name ??
                  project.created_by_name ??
                  'Administrador'}
              </span>
              {project.start_date && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(project.start_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
              {project.end_date && (
                <span className="flex items-center gap-1">
                  até{' '}
                  {new Date(project.end_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
              {totalEstimatedHours > 0 && (
                <span className="text-purple-400 font-semibold">
                  {totalEstimatedHours}h estimadas
                </span>
              )}
              {totalComputedHours > 0 && (
                <span className="text-ohmega-green font-semibold">
                  {totalComputedHours}h registradas totais
                </span>
              )}
              {project.reviewer_name && (
                <span className="flex items-center gap-1 text-purple-400">
                  <UserCheck className="w-3 h-3" />
                  {project.reviewer_name}
                </span>
              )}
            </div>
            {/* Tempo restante */}
            {daysRemaining !== null && project.status !== 'concluido' && (
              <div
                className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg ${DEADLINE_CLASSES[deadlineTone(daysRemaining)]}`}
              >
                <Calendar className="w-3 h-3" />
                {deadlineLabel(daysRemaining)}
              </div>
            )}
          </div>

          {/* Botões header */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isCreator && (
              <button
                onClick={onEdit}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-700 text-xs font-semibold text-gray-400 hover:text-white hover:border-gray-500 transition active:scale-95"
              >
                <Settings className="w-3.5 h-3.5" />
                Editar
              </button>
            )}
            {/* Status */}
            <div className="relative">
              <button
                onClick={onToggleStatus}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-700 text-sm font-bold hover:border-gray-500 transition active:scale-95 capitalize"
              >
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: statusDotColor(project.status) }}
                />
                {project.status ?? 'ativo'} <ChevronDown className="w-3 h-3" />
              </button>
              {editingStatus && (
                <div className="absolute top-full right-0 mt-1 bg-[#1e1e1e] border border-gray-700 rounded-xl shadow-2xl z-20 overflow-hidden min-w-[150px]">
                  {PROJ_STATUSES.map(s => (
                    <button
                      key={s}
                      onClick={() => onPickStatus(s)}
                      className={`flex items-center gap-2 w-full text-left px-4 py-2.5 text-sm hover:bg-[#121212] transition capitalize ${project.status === s ? 'text-ohmega-green font-bold' : 'text-gray-300'}`}
                    >
                      {s}
                      {project.status === s && <span className="ml-auto text-ohmega-green">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* /flex gap-2 botões header */}
        </div>

        {/* Progresso + métricas */}
        <div className="mt-5 pt-5 border-t border-gray-800 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs text-gray-500">
              <span>
                {completedTasks}/{tasksCount} tarefas
              </span>
              <span className="font-bold" style={{ color: project.cover_color ?? '#00FFA3' }}>
                {pct}%
              </span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-2">
              <div
                className="h-2 rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, backgroundColor: project.cover_color ?? '#00FFA3' }}
              />
            </div>
          </div>
          {totalEstimatedHours > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-gray-500">
                <span>
                  <Clock className="w-3 h-3 inline mr-1" />
                  {totalComputedHours}h / {totalEstimatedHours}h
                </span>
                <span className="font-bold text-purple-400">
                  {hoursProgress(totalComputedHours, totalEstimatedHours)}%
                </span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all duration-700 bg-purple-500"
                  style={{ width: `${hoursProgress(totalComputedHours, totalEstimatedHours)}%` }}
                />
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{inProgress} em andamento</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Users className="w-3.5 h-3.5" />
            <span>
              {membersCount} membro{membersCount !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

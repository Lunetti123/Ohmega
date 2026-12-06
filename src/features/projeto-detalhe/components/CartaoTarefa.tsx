import { Edit2, SquareCheck, Trash2, Users } from 'lucide-react';
import type { TarefaProjeto, UsuarioProjeto } from '../types';
import {
  PRIORITIES,
  TASK_TYPE_ICONS,
  checklistOf,
  checklistProgress,
  isTaskOverdue,
  moveTargets,
  type ColunaTarefa,
} from '../view';

interface Props {
  task: TarefaProjeto;
  /** A coluna do quadro em que o cartão está. */
  col: ColunaTarefa;
  reviewerId: string | null;
  allUsers: UsuarioProjeto[];
  canManage: boolean;
  onMove: (taskId: string, status: string) => void;
  onEdit: (task: TarefaProjeto) => void;
  onAskDelete: (taskId: string) => void;
  onToggleChecklist: (taskId: string, itemId: string) => void;
}

/** O cartão de uma tarefa no quadro: tipo, título, checklist, responsáveis, prazo e atalhos de mover. */
export default function CartaoTarefa({
  task,
  col,
  reviewerId,
  allUsers,
  canManage,
  onMove,
  onEdit,
  onAskDelete,
  onToggleChecklist,
}: Props) {
  const prio = PRIORITIES.find(p => p.key === task.priority);
  const isOverdue = isTaskOverdue(task, col.key);
  const checklist = checklistOf(task);
  const { done: checkDone } = checklistProgress(checklist);
  const assignedUser = allUsers.find(u => u.id === task.assigned_to);

  return (
    <div
      className="bg-[#0e0e0e] border border-gray-800 rounded-xl p-3.5 group hover:border-gray-600 transition-all cursor-default"
      style={{ borderLeftColor: col.color + '60', borderLeftWidth: '3px' }}
    >
      {/* Tipo badge + Título + ações */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          {task.task_type && task.task_type !== 'tarefa' && (
            <span className="text-[9px] font-bold text-gray-500 mb-1 block uppercase tracking-wide">
              {TASK_TYPE_ICONS[task.task_type] ?? '📋'} {task.task_type}
            </span>
          )}
          <p className="font-semibold text-sm text-white leading-snug">{task.title}</p>
        </div>
        {canManage && (
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5">
            <button
              onClick={() => onMove(task.id, 'concluida')}
              title="Marcar como concluída"
              className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:text-ohmega-green hover:bg-ohmega-green/10 transition active:scale-90"
            >
              <SquareCheck className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onEdit(task)}
              className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:text-blue-400 hover:bg-blue-400/10 transition active:scale-90"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <button
              onClick={() => onAskDelete(task.id)}
              className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
      {/* Descrição */}
      {task.description && (
        <p className="text-[11px] text-gray-600 mt-1.5 leading-relaxed line-clamp-2">
          {task.description}
        </p>
      )}
      {/* Checklist inline clicável */}
      {checklist.length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          {checklist.map(item => (
            <button
              key={item.id}
              onClick={() => canManage && onToggleChecklist(task.id, item.id)}
              className={`flex items-center gap-2 w-full text-left group/cl ${canManage ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div
                className={`w-3.5 h-3.5 rounded flex-shrink-0 border flex items-center justify-center transition-all ${item.done ? 'bg-ohmega-green border-ohmega-green' : 'border-gray-600 group-hover/cl:border-gray-400'}`}
              >
                {item.done && <span className="text-[8px] text-ohmega-dark font-black">✓</span>}
              </div>
              <span
                className={`text-[11px] leading-snug transition-colors ${item.done ? 'line-through text-gray-600' : 'text-gray-400 group-hover/cl:text-gray-300'}`}
              >
                {item.text}
              </span>
            </button>
          ))}
          <div className="flex items-center gap-1.5 mt-1.5">
            <div className="flex-1 h-0.5 bg-gray-800 rounded-full">
              <div
                className="h-0.5 rounded-full bg-ohmega-green transition-all"
                style={{ width: `${(checkDone / checklist.length) * 100}%` }}
              />
            </div>
            <span className="text-[9px] text-gray-600 flex-shrink-0">
              {checkDone}/{checklist.length}
            </span>
          </div>
        </div>
      )}
      {/* Meta info */}
      <div className="flex flex-wrap gap-x-3 gap-y-2 mt-2.5 items-center">
        {task.assigned_cargo && (
          <span className="flex items-center gap-1 text-[10px] text-purple-400 font-semibold">
            <Users className="w-3 h-3 flex-shrink-0" />
            {task.assigned_cargo}
          </span>
        )}
        {/* Renderização de Múltiplos Usuários */}
        {Array.isArray(task.assigned_users) && task.assigned_users.length > 0 ? (
          <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
            <div className="flex -space-x-1.5">
              {task.assigned_users.map((u, idx) => {
                const fullUser = allUsers.find(x => x.id === u.id);
                return (
                  <span
                    key={u.id + idx}
                    title={u.name}
                    className="w-5 h-5 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[9px] font-bold text-ohmega-dark flex-shrink-0 overflow-hidden border border-[#0e0e0e]"
                  >
                    {fullUser?.avatar_url ? (
                      <img
                        src={fullUser.avatar_url}
                        alt={u.name}
                        loading="lazy"
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      u.name.charAt(0).toUpperCase()
                    )}
                  </span>
                );
              })}
            </div>
            <span className="truncate max-w-[120px]">
              {task.assigned_users.map(u => u.name.split(' ')[0]).join(', ')}
            </span>
          </div>
        ) : (
          task.assigned_to_name && (
            <span className="flex items-center gap-1 text-[10px] text-gray-500">
              <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[8px] font-bold text-ohmega-dark flex-shrink-0 overflow-hidden">
                {assignedUser?.avatar_url ? (
                  <img
                    src={assignedUser.avatar_url}
                    alt={task.assigned_to_name}
                    loading="lazy"
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  task.assigned_to_name.charAt(0).toUpperCase()
                )}
              </span>
              {task.assigned_to_name}
            </span>
          )
        )}
        {task.due_date && (
          <span
            className={`text-[10px] font-semibold ${isOverdue ? 'text-red-400' : 'text-gray-500'}`}
          >
            {isOverdue ? '⚠ ' : ''}
            {new Date(task.due_date + 'T00:00:00').toLocaleDateString('pt-BR', {
              day: 'numeric',
              month: 'short',
            })}
          </span>
        )}
        {prio && <span className={`text-[10px] font-bold ${prio.c}`}>{prio.label}</span>}
      </div>
      {/* Mover entre colunas */}
      {canManage && (
        <div className="flex gap-1 mt-3 flex-wrap border-t border-gray-800/60 pt-2.5">
          {moveTargets(col.key, reviewerId).map(s => (
            <button
              key={s.key}
              onClick={() => onMove(task.id, s.key)}
              className="text-[9px] font-bold px-2 py-1 rounded-lg border transition-all hover:scale-105 active:scale-95"
              style={{ borderColor: s.color + '50', color: s.color, background: s.color + '12' }}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

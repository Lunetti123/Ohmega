import { Plus } from 'lucide-react';
import type { TarefaProjeto, UsuarioProjeto } from '../types';
import { columnsFor } from '../view';
import CartaoTarefa from './CartaoTarefa';

interface Props {
  tasks: TarefaProjeto[];
  reviewerId: string | null;
  allUsers: UsuarioProjeto[];
  canManage: boolean;
  onCreate: () => void;
  onMove: (taskId: string, status: string) => void;
  onEdit: (task: TarefaProjeto) => void;
  onAskDelete: (taskId: string) => void;
  onToggleChecklist: (taskId: string, itemId: string) => void;
}

/** A aba "Tarefas": o quadro com uma coluna por status ("Revisão" só quando há revisor). */
export default function QuadroTarefas({
  tasks,
  reviewerId,
  allUsers,
  canManage,
  onCreate,
  onMove,
  onEdit,
  onAskDelete,
  onToggleChecklist,
}: Props) {
  const concluidas = tasks.filter(t => t.status === 'concluida').length;

  return (
    <div className="animate-fade-in-up">
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="font-bold text-lg">Quadro de Tarefas</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {tasks.length} tarefa{tasks.length !== 1 ? 's' : ''} · {concluidas} concluída
            {concluidas !== 1 ? 's' : ''}
          </p>
        </div>
        {canManage && (
          <button
            onClick={onCreate}
            className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm hover:shadow-[0_0_14px_rgba(0,255,163,0.3)]"
          >
            <Plus className="w-4 h-4" />
            Nova Tarefa
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {columnsFor(reviewerId).map(col => {
          const colTasks = tasks.filter(t => t.status === col.key);
          return (
            <div
              key={col.key}
              className="flex flex-col bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden min-h-[240px]"
            >
              {/* Cabeçalho da coluna */}
              <div className="h-1 w-full" style={{ backgroundColor: col.color }} />
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800/60">
                <span className={`text-base leading-none ${col.text}`}>{col.icon}</span>
                <span className={`text-xs font-bold uppercase tracking-wider ${col.text}`}>
                  {col.label}
                </span>
                <span
                  className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: col.color + '20', color: col.color }}
                >
                  {colTasks.length}
                </span>
              </div>
              {/* Cards */}
              <div className="flex-1 p-3 space-y-2.5 overflow-y-auto max-h-[65vh]">
                {colTasks.map(task => (
                  <CartaoTarefa
                    key={task.id}
                    task={task}
                    col={col}
                    reviewerId={reviewerId}
                    allUsers={allUsers}
                    canManage={canManage}
                    onMove={onMove}
                    onEdit={onEdit}
                    onAskDelete={onAskDelete}
                    onToggleChecklist={onToggleChecklist}
                  />
                ))}
                {colTasks.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 gap-2">
                    <div className="w-8 h-8 rounded-full border border-gray-800 flex items-center justify-center">
                      <span className={`text-sm ${col.text} opacity-30`}>{col.icon}</span>
                    </div>
                    <p className="text-gray-700 text-[11px] text-center">Sem tarefas aqui</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

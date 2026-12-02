import { useNavigate } from 'react-router-dom';
import { ListTodo } from 'lucide-react';
import { parseDbDate } from '../../../lib/dates';
import type { TarefaDashboard } from '../types';
import { PRIORITY_CFG, STATUS_COLORS, STATUS_LABELS } from '../view';

interface MinhasTarefasProps {
  /** As tarefas pendentes atribuídas à pessoa; o quadro mostra as 6 primeiras. */
  tasks: TarefaDashboard[];
  /** Título de cada projeto pelo id (usado quando a tarefa não veio com o título do projeto). */
  projectsMap: Record<string, string>;
}

/** As tarefas pendentes da pessoa em todos os projetos. */
export default function MinhasTarefas({ tasks: myTasks, projectsMap }: MinhasTarefasProps) {
  const navigate = useNavigate();
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-2">
          <ListTodo className="w-5 h-5 text-ohmega-green" />
          <h4 className="font-bold text-white">Minhas Tarefas</h4>
          {myTasks.length > 0 && (
            <span className="text-xs font-bold text-ohmega-green bg-ohmega-green/10 border border-ohmega-green/20 px-2 py-0.5 rounded-full">
              {myTasks.length} pendente{myTasks.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <button
          onClick={() => navigate('/projetos')}
          className="text-xs text-gray-500 hover:text-ohmega-green transition"
        >
          Ver projetos →
        </button>
      </div>
      {myTasks.length === 0 ? (
        <div className="text-center py-8 text-gray-600">
          <ListTodo className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm font-bold">Nenhuma tarefa atribuída a você</p>
          <p className="text-xs mt-1">Bora pegar algumas tarefas nos projetos! ⚡</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {myTasks.slice(0, 6).map(task => {
            const prio = PRIORITY_CFG[task.priority ?? ''] ?? PRIORITY_CFG.media;
            const projectTitle = task.projects?.title ?? projectsMap[task.project_id] ?? 'Projeto';
            return (
              <div
                key={task.id}
                onClick={() => navigate(`/projetos/${task.project_id}`)}
                className="p-4 rounded-xl bg-[#121212] border border-gray-800 hover:border-gray-700 hover:bg-[#1a1a1a] transition cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="font-bold text-sm text-white group-hover:text-ohmega-green transition truncate flex-1">
                    {task.title}
                  </p>
                  <span
                    className={`flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border flex-shrink-0 ${STATUS_COLORS[task.status] ?? 'text-gray-400 bg-gray-800 border-gray-700'}`}
                  >
                    {STATUS_LABELS[task.status] ?? task.status}
                  </span>
                </div>
                <p className="text-[10px] text-gray-600 truncate mb-2">{projectTitle}</p>
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${prio.dot}`} />
                  <span className={`text-[10px] font-bold ${prio.color}`}>{prio.label}</span>
                  {task.due_date && (
                    <span className="text-[10px] text-gray-600 ml-auto">
                      {parseDbDate(task.due_date).toLocaleDateString('pt-BR', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

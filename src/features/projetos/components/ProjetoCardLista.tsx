import { Copy, Pencil, Trash2 } from 'lucide-react';
import type { ContagemTarefas, ProjetoItem } from '../types';
import { PRIORITIES, getDaysLeft, getProgressPct, getStatusCfg, getTypeCfg } from '../view';

interface ProjetoCardListaProps {
  proj: ProjetoItem;
  /** Posição na lista, para o atraso da animação de entrada. */
  index: number;
  taskCount: ContagemTarefas | undefined;
  memberCount: number;
  canManage: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onClone: () => void;
  onDelete: () => void;
}

/** O projeto como uma linha da lista. Clicar na linha abre o projeto. */
export default function ProjetoCardLista({
  proj,
  index: idx,
  taskCount: tc,
  memberCount: mc,
  canManage,
  onOpen,
  onEdit,
  onClone,
  onDelete,
}: ProjetoCardListaProps) {
  const st = getStatusCfg(proj.status);
  const ty = getTypeCfg(proj.type);
  const pct = getProgressPct(tc);
  const prio = PRIORITIES.find(p => p.key === proj.priority);
  const color = proj.cover_color ?? ty.color;
  const daysLeft = getDaysLeft(proj.end_date);

  return (
    <div
      className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden hover:border-gray-600 transition-all animate-fade-in-up group cursor-pointer"
      style={{
        animationDelay: `${Math.min(idx, 10) * 0.04}s`,
        borderLeftColor: color,
        borderLeftWidth: '4px',
      }}
      onClick={onOpen}
    >
      <div className="p-4 flex items-center gap-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
          style={{ backgroundColor: ty.color + '20' }}
        >
          {ty.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-white group-hover:text-ohmega-green transition truncate">
              {proj.title}
            </h3>
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0"
              style={{ color: ty.color, borderColor: ty.color + '40', background: ty.color + '15' }}
            >
              {ty.label}
            </span>
            <span className={`text-[10px] font-bold flex-shrink-0 ${st.color}`}>{st.label}</span>
            {prio && (
              <span className={`text-[10px] font-bold flex-shrink-0 ${prio.c}`}>{prio.label}</span>
            )}
          </div>
          {proj.reviewer_name && (
            <p className="text-[10px] text-gray-500 mt-0.5">
              {proj.type === 'pesquisa' ? '🎓' : '👁️'} {proj.reviewer_name}
            </p>
          )}
          {tc && tc.total > 0 && (
            <div className="flex items-center gap-2 mt-1.5">
              <div className="flex-1 h-1 bg-gray-800 rounded-full max-w-[120px]">
                <div
                  className="h-1 rounded-full"
                  style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#00FFA3' : color }}
                />
              </div>
              <span className="text-[10px] text-gray-500">{pct}%</span>
            </div>
          )}
        </div>
        <div className="hidden md:flex items-center gap-4 text-xs text-gray-500 flex-shrink-0">
          <span>{mc} membros</span>
          <span>{tc?.total ?? 0} tarefas</span>
          {daysLeft !== null && (
            <span
              className={
                daysLeft < 0 ? 'text-red-400' : daysLeft <= 7 ? 'text-yellow-400' : 'text-gray-600'
              }
            >
              {daysLeft < 0 ? `${Math.abs(daysLeft)}d atraso` : `${daysLeft}d`}
            </span>
          )}
        </div>
        {canManage && (
          <div className="flex gap-1 flex-shrink-0">
            <button
              onClick={e => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-2 rounded-xl text-gray-600 hover:text-blue-400 hover:bg-blue-400/10 transition active:scale-90"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                onClone();
              }}
              className="p-2 rounded-xl text-gray-600 hover:text-purple-400 hover:bg-purple-400/10 transition active:scale-90"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={e => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-2 rounded-xl text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { Calendar, ChevronRight, Clock, Copy, Pencil, Trash2, UserCheck } from 'lucide-react';
import { parseDbDate } from '../../../lib/dates';
import type { ContagemTarefas, ProjetoItem } from '../types';
import { PRIORITIES, getDaysLeft, getProgressPct, getStatusCfg, getTypeCfg } from '../view';

interface ProjetoCardGridProps {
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

/** O projeto como um cartão, com prazo, métricas, progresso e as ações. */
export default function ProjetoCardGrid({
  proj,
  index: idx,
  taskCount: tc,
  memberCount: mc,
  canManage,
  onOpen,
  onEdit,
  onClone,
  onDelete,
}: ProjetoCardGridProps) {
  const st = getStatusCfg(proj.status);
  const ty = getTypeCfg(proj.type);
  const pct = getProgressPct(tc);
  const prio = PRIORITIES.find(p => p.key === proj.priority);
  const color = proj.cover_color ?? ty.color;
  const daysLeft = getDaysLeft(proj.end_date);

  return (
    <div
      className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden shadow-xl hover:border-gray-600 hover:shadow-[0_0_24px_rgba(0,0,0,0.4)] transition-all hover:-translate-y-0.5 animate-fade-in-up flex flex-col group"
      style={{ animationDelay: `${idx * 0.05}s` }}
    >
      {/* Faixa de cor */}
      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />

      {/* Header do card */}
      <div className="px-5 pt-4 pb-0 flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
            style={{ backgroundColor: ty.color + '18' }}
          >
            {ty.emoji}
          </div>
          <div>
            <p
              className="text-[11px] font-extrabold uppercase tracking-wider"
              style={{ color: ty.color }}
            >
              {ty.label}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.dot }} />
              <span className={`text-[10px] font-bold ${st.color}`}>{st.label}</span>
            </div>
          </div>
        </div>
        {prio && <span className={`text-[10px] font-bold mt-1 ${prio.c}`}>{prio.label}</span>}
      </div>

      <div className="p-5 flex flex-col gap-3 flex-1">
        <div>
          <h3 className="font-extrabold text-base text-white leading-snug group-hover:text-ohmega-green transition-colors line-clamp-2">
            {proj.title}
          </h3>
          {proj.description && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{proj.description}</p>
          )}
        </div>

        {/* Revisor / Orientador */}
        {proj.reviewer_name && (
          <div className="flex items-center gap-2 text-xs bg-white/3 rounded-lg px-2 py-1.5 border border-gray-800">
            <UserCheck className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
            <span className="text-gray-500">
              {proj.type === 'pesquisa' ? 'Orientador:' : 'Revisor:'}
            </span>
            <span className="text-white font-semibold truncate">{proj.reviewer_name}</span>
          </div>
        )}

        {/* Badge prazo */}
        {daysLeft !== null && (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border w-fit ${
              daysLeft < 0
                ? 'text-red-400 border-red-500/30 bg-red-500/10'
                : daysLeft <= 7
                  ? 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10'
                  : 'text-gray-500 border-gray-700 bg-gray-800/50'
            }`}
          >
            📅{' '}
            {daysLeft < 0
              ? `${Math.abs(daysLeft)}d atrasado`
              : daysLeft === 0
                ? 'Vence hoje!'
                : `${daysLeft}d restantes`}
          </span>
        )}

        {/* Métricas */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-[#121212] rounded-xl p-2 border border-gray-800">
            <p className="text-xs font-bold text-white">{mc}</p>
            <p className="text-[9px] text-gray-600 uppercase">Membros</p>
          </div>
          <div className="bg-[#121212] rounded-xl p-2 border border-gray-800">
            <p className="text-xs font-bold text-white">{tc?.total ?? 0}</p>
            <p className="text-[9px] text-gray-600 uppercase">Tarefas</p>
          </div>
          <div className="bg-[#121212] rounded-xl p-2 border border-gray-800">
            <p className="text-xs font-bold" style={{ color: pct === 100 ? '#00FFA3' : color }}>
              {pct}%
            </p>
            <p className="text-[9px] text-gray-600 uppercase">Feito</p>
          </div>
        </div>

        {tc && tc.total > 0 && (
          <div className="w-full bg-gray-800 rounded-full h-1">
            <div
              className="h-1 rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#00FFA3' : color }}
            />
          </div>
        )}

        {/* Datas / horas */}
        <div className="flex gap-3 text-[10px] text-gray-600">
          {proj.start_date && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {parseDbDate(proj.start_date).toLocaleDateString('pt-BR', {
                day: 'numeric',
                month: 'short',
              })}
            </span>
          )}
          {proj.estimated_hours && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {proj.estimated_hours}h est.
            </span>
          )}
        </div>

        {/* Rodapé de ações */}
        <div className="flex gap-2 pt-3 border-t border-gray-800 mt-auto">
          <button
            onClick={onOpen}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 hover:brightness-110"
            style={{ backgroundColor: color + '20', color, border: `1px solid ${color}40` }}
          >
            <ChevronRight className="w-3.5 h-3.5" />
            Abrir
          </button>
          {canManage && (
            <>
              <button
                onClick={onEdit}
                title="Editar"
                className="px-3 py-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/25 text-xs hover:bg-blue-500/20 transition active:scale-95"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onClone}
                title="Clonar"
                className="px-3 py-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/25 text-xs hover:bg-purple-500/20 transition active:scale-95"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onDelete}
                title="Apagar"
                className="px-3 py-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/25 text-xs hover:bg-red-500/20 transition active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

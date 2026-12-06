import { Clock, Eye, ExternalLink, Repeat } from 'lucide-react';
import { fmtTime, getEventStyle, isOverdue } from '../eventos';
import type { EventoAgenda, EventoNaTela } from '../types';
import { PRIORITIES } from '../view';

type Progresso = { done: number; total: number; pct: number } | null;

interface DiaSelecionadoProps {
  selDate: string | null;
  /** Os eventos do dia, já filtrados. */
  events: EventoNaTela<EventoAgenda>[];
  todayStr: string;
  getProgress: (evId: string) => Progresso;
  onOpenEvent: (ev: EventoNaTela<EventoAgenda>) => void;
  /** "+ Criar" quando o dia está vazio. */
  onCreate: (date: string) => void;
}

/** "Dia selecionado": os eventos do dia que foi clicado no calendário. */
export function DiaSelecionado({
  selDate,
  events: selEvs,
  todayStr,
  getProgress,
  onOpenEvent,
  onCreate,
}: DiaSelecionadoProps) {
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl">
      <h3 className="font-bold text-base mb-2 capitalize">
        {selDate
          ? new Date(selDate + 'T00:00:00').toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })
          : 'Selecione um dia'}
      </h3>
      {selDate && selEvs.length === 0 && (
        <p className="text-gray-500 text-sm py-4 text-center">
          Nenhum evento.{' '}
          <button
            onClick={() => onCreate(selDate)}
            className="text-ohmega-green hover:underline font-bold"
          >
            + Criar
          </button>
        </p>
      )}
      <div className="space-y-2 max-h-[260px] overflow-y-auto mt-2">
        {selEvs.map(ev => {
          const s = getEventStyle(ev);
          const prio = PRIORITIES.find(p => p.key === (ev.priority ?? 'media'));
          const prog = getProgress(ev.id);
          const overdue = isOverdue(ev, todayStr);
          return (
            <div
              key={ev.id}
              onClick={() => onOpenEvent(ev)}
              style={{ borderLeftColor: overdue ? '#EF4444' : s.color }}
              className={`p-3 rounded-xl bg-[#121212] border border-gray-800 border-l-4 hover:bg-[#1a1a1a] transition cursor-pointer group ${ev.status === 'concluido' ? 'opacity-60' : ''} ${overdue ? 'border-red-500/20' : ''} ${ev._isProject ? 'border-dashed' : ''}`}
            >
              <div className="flex justify-between items-start">
                <h4
                  className={`font-bold text-sm group-hover:text-ohmega-green transition ${ev.status === 'concluido' ? 'line-through' : ''}`}
                >
                  {s.emoji} {ev.title}
                </h4>
                {ev._isProject ? (
                  <ExternalLink className="w-3.5 h-3.5 text-orange-400 opacity-0 group-hover:opacity-100 transition flex-shrink-0" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-gray-600 opacity-0 group-hover:opacity-100 transition flex-shrink-0" />
                )}
              </div>
              <div className="flex gap-2 mt-1 flex-wrap">
                {ev._isProject && (
                  <span className="text-[10px] font-bold text-orange-400 bg-orange-400/10 px-1.5 py-0.5 rounded-full">
                    Projeto
                  </span>
                )}
                {ev.start_time && (
                  <span className="text-[10px] text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {fmtTime(ev.start_time)}
                    {ev.end_time && ` - ${fmtTime(ev.end_time)}`}
                  </span>
                )}
                {prio && <span className={`text-[10px] font-bold ${prio.c}`}>{prio.label}</span>}
                {overdue && <span className="text-[10px] font-bold text-red-400">⚠️ Atrasado</span>}
              </div>
              {prog && (
                <div className="mt-2">
                  <div className="w-full bg-gray-800 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full transition-all"
                      style={{ width: prog.pct + '%', backgroundColor: s.color }}
                    />
                  </div>
                  <span className="text-[9px] text-gray-500">
                    {prog.done}/{prog.total} concluídos
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ProximosEventosProps {
  /** Eventos de hoje em diante; o painel mostra os 8 primeiros. */
  events: EventoNaTela<EventoAgenda>[];
  /** Clicar num evento: abre o projeto, ou leva o calendário até o mês dele e abre os detalhes. */
  onPick: (ev: EventoNaTela<EventoAgenda>) => void;
}

/** "Próximos Eventos": os 8 que vêm a seguir. */
export function ProximosEventos({ events: uniqueUpcoming, onPick }: ProximosEventosProps) {
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl">
      <h3 className="font-bold text-base mb-4">Próximos Eventos</h3>
      <div className="space-y-2 max-h-[280px] overflow-y-auto">
        {uniqueUpcoming.slice(0, 8).map(ev => {
          const s = getEventStyle(ev);
          const prio = PRIORITIES.find(p => p.key === (ev.priority ?? 'media'));
          return (
            <div
              key={ev.id}
              onClick={() => onPick(ev)}
              className="flex gap-3 items-start p-2 rounded-xl hover:bg-[#121212] transition cursor-pointer group"
            >
              <div
                className="w-2 h-2 mt-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: s.color, boxShadow: `0 0 6px ${s.color}` }}
              />
              <div className="flex-1 min-w-0">
                <h5
                  className={`font-bold text-sm truncate group-hover:text-ohmega-green transition ${ev.status === 'concluido' ? 'line-through opacity-50' : ''}`}
                >
                  {s.emoji} {ev.title}
                </h5>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[10px] text-gray-500">
                    {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                      day: 'numeric',
                      month: 'short',
                    })}
                    {ev.start_time && ` • ${fmtTime(ev.start_time)}`}
                  </p>
                  {ev._isProject && (
                    <span className="text-[9px] font-bold text-orange-400">Projeto</span>
                  )}
                  {!ev._isProject && prio && (
                    <span className={`text-[9px] font-bold ${prio.c}`}>{prio.label}</span>
                  )}
                </div>
              </div>
              {ev._isProject ? (
                <ExternalLink className="w-3 h-3 text-orange-400/40 group-hover:text-orange-400 mt-1.5 flex-shrink-0 transition" />
              ) : (
                ev.recurrence_type !== 'none' && (
                  <Repeat className="w-3 h-3 text-gray-600 mt-1.5 flex-shrink-0" />
                )
              )}
            </div>
          );
        })}
        {uniqueUpcoming.length === 0 && (
          <p className="text-gray-500 text-sm text-center py-4">Nenhum evento futuro 🎯</p>
        )}
      </div>
    </div>
  );
}

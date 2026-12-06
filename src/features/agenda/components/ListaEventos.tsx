import {
  Calendar as CalendarIcon,
  Clock,
  ExternalLink,
  Eye,
  MapPin,
  Users as UsersIcon,
} from 'lucide-react';
import { fmtTime, getEventStyle, isOverdue } from '../eventos';
import type { EventoAgenda, EventoNaTela, MembroEvento } from '../types';
import { PRIORITIES, STATUSES } from '../view';

type Progresso = { done: number; total: number; pct: number } | null;

interface ListaEventosProps {
  /** Os eventos agrupados por mês ("Dezembro 2026"), na ordem em que os meses aparecem. */
  byMonth: Record<string, EventoNaTela<EventoAgenda>[]>;
  todayStr: string;
  getProgress: (evId: string) => Progresso;
  getMembers: (evId: string) => MembroEvento[];
  onOpenEvent: (ev: EventoNaTela<EventoAgenda>) => void;
}

/** O modo lista: os eventos mês a mês. */
export default function ListaEventos({
  byMonth: listByMonth,
  todayStr,
  getProgress,
  getMembers,
  onOpenEvent,
}: ListaEventosProps) {
  return (
    <div className="space-y-8 animate-fade-in-up">
      {Object.keys(listByMonth).length === 0 && (
        <div className="text-center py-20 text-gray-600">
          <CalendarIcon className="w-16 h-16 mx-auto mb-4 opacity-40" />
          <p className="text-lg font-bold">Nenhum evento encontrado</p>
          <p className="text-sm mt-1">Tente remover os filtros ou criar um novo evento.</p>
        </div>
      )}
      {Object.entries(listByMonth).map(([month, evs]) => (
        <div key={month}>
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-ohmega-green" />
            {month}
          </h3>
          <div className="space-y-3">
            {evs.map(ev => {
              const s = getEventStyle(ev);
              const prog = getProgress(ev.id);
              const prio = PRIORITIES.find(p => p.key === (ev.priority ?? 'media'));
              const stat = STATUSES.find(st => st.key === (ev.status ?? 'pendente'));
              const overdue = isOverdue(ev, todayStr);
              const mems = getMembers(ev.id);
              return (
                <div
                  key={ev.id}
                  onClick={() => onOpenEvent(ev)}
                  style={{ borderLeftColor: overdue ? '#EF4444' : s.color }}
                  className={`bg-[#161616] border border-gray-800 border-l-4 rounded-2xl p-5 hover:bg-[#1a1a1a] transition cursor-pointer group flex items-start gap-5 ${ev.status === 'concluido' ? 'opacity-60' : ''} ${ev._isProject ? 'border-dashed' : ''}`}
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                    style={{ backgroundColor: s.color + '20' }}
                  >
                    {s.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3 flex-wrap">
                      <h4
                        className={`font-extrabold text-base group-hover:text-ohmega-green transition ${ev.status === 'concluido' ? 'line-through' : ''}`}
                      >
                        {ev.title}
                      </h4>
                      {ev._isProject && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-400/10 text-orange-400">
                          Projeto
                        </span>
                      )}
                      {!ev._isProject && prio && (
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 ${prio.c}`}
                        >
                          {prio.label}
                        </span>
                      )}
                      {!ev._isProject && stat && (
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 ${stat.c}`}
                        >
                          {stat.label}
                        </span>
                      )}
                      {overdue && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-400">
                          ⚠️ Atrasado
                        </span>
                      )}
                    </div>
                    <div className="flex gap-4 mt-1.5 flex-wrap text-xs text-gray-500">
                      <span className="capitalize flex items-center gap-1">
                        <CalendarIcon className="w-3 h-3" />
                        {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                        })}
                      </span>
                      {ev.start_time && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {fmtTime(ev.start_time)}
                          {ev.end_time && ` - ${fmtTime(ev.end_time)}`}
                        </span>
                      )}
                      {!ev._isProject && ev.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {ev.location}
                        </span>
                      )}
                      {!ev._isProject && mems.length > 0 && (
                        <span className="flex items-center gap-1">
                          <UsersIcon className="w-3 h-3" />
                          {mems.length} membro{mems.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    {ev.description && (
                      <p className="text-xs text-gray-600 mt-1.5 truncate">{ev.description}</p>
                    )}
                    {!ev._isProject && prog && (
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 bg-gray-800 rounded-full h-1.5">
                          <div
                            className="h-1.5 rounded-full transition-all"
                            style={{ width: prog.pct + '%', backgroundColor: s.color }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-500 flex-shrink-0">
                          {prog.pct}% ({prog.done}/{prog.total})
                        </span>
                      </div>
                    )}
                  </div>
                  {ev._isProject ? (
                    <ExternalLink className="w-4 h-4 text-orange-400 opacity-0 group-hover:opacity-100 transition flex-shrink-0 mt-1" />
                  ) : (
                    <Eye className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100 transition flex-shrink-0 mt-1" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

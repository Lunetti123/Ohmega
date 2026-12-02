import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, CheckCircle, Clock } from 'lucide-react';
import { fmtTime, getEventStyle } from '../../agenda/eventos';
import type { EventoBase } from '../../agenda/types';
import type { MarcaEvento } from '../types';

type Progresso = { done: number; total: number; pct: number } | null;

interface AgendaResumoProps {
  nextEvent: EventoBase | undefined;
  myPending: MarcaEvento[];
  myUpcomingEvents: EventoBase[];
  /** Progresso de um evento (quantos dos marcados já concluíram), se alguém foi marcado. */
  getProgress: (evId: string) => Progresso;
}

/** O próximo evento da equipe (grande) e "Minha Agenda" (os 5 próximos em que a pessoa está marcada). */
export default function AgendaResumo({
  nextEvent,
  myPending,
  myUpcomingEvents,
  getProgress,
}: AgendaResumoProps) {
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
      {/* Próximo Evento */}
      <div className="lg:col-span-2 bg-gradient-to-br from-[#1e1e1e] to-[#161616] border border-gray-800 rounded-2xl p-6 shadow-xl relative overflow-hidden group hover:border-gray-700 transition">
        <div className="absolute right-0 bottom-0 opacity-[0.06] translate-x-4 translate-y-4 pointer-events-none">
          <CalendarIcon className="w-52 h-52 text-ohmega-green" />
        </div>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-full bg-ohmega-green/15 flex items-center justify-center border border-ohmega-green/25">
            <Clock className="w-4 h-4 text-ohmega-green" />
          </div>
          <h4 className="text-gray-400 font-bold uppercase tracking-wider text-xs">
            Próximo Evento
          </h4>
        </div>
        {nextEvent ? (
          (() => {
            const s = getEventStyle(nextEvent);
            return (
              <>
                <h3 className="text-2xl font-extrabold text-white mb-2">
                  {s.emoji} {nextEvent.title}
                </h3>
                <div className="flex gap-3 text-sm items-center mb-6 flex-wrap">
                  <span
                    className="font-semibold bg-[#121212] px-3 py-1 rounded-lg border border-gray-800 capitalize"
                    style={{ color: s.color }}
                  >
                    {new Date(nextEvent.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                  </span>
                  {nextEvent.start_time && (
                    <span className="text-gray-400">
                      {fmtTime(nextEvent.start_time)}
                      {nextEvent.end_time ? ` às ${fmtTime(nextEvent.end_time)}` : ''}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => navigate('/agenda')}
                  className="px-5 py-2 bg-transparent border border-ohmega-green text-ohmega-green font-bold rounded-lg hover:bg-ohmega-green hover:text-ohmega-dark transition-all group-hover:shadow-[0_0_14px_rgba(0,255,163,0.3)] active:scale-95"
                >
                  Ver na Agenda →
                </button>
              </>
            );
          })()
        ) : (
          <div>
            <h3 className="text-xl font-bold text-gray-500 mb-4">Nenhum evento agendado</h3>
            <button
              onClick={() => navigate('/agenda')}
              className="px-5 py-2 bg-ohmega-green text-ohmega-dark font-bold rounded-lg hover:bg-emerald-400 transition active:scale-95"
            >
              Ir para Agenda →
            </button>
          </div>
        )}
      </div>

      {/* Minha Agenda */}
      <div className="bg-[#161616] border border-gray-800 rounded-2xl p-5 shadow-xl hover:border-gray-700 transition">
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle className="w-4 h-4 text-ohmega-green" />
          <h4 className="font-bold text-sm uppercase tracking-wider text-gray-400">Minha Agenda</h4>
          {myPending.length > 0 && (
            <span className="ml-auto text-xs font-bold text-ohmega-green bg-ohmega-green/10 px-2 py-0.5 rounded-full border border-ohmega-green/20">
              {myPending.length} pendente{myPending.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {myUpcomingEvents.length === 0 ? (
          <p className="text-gray-600 text-sm text-center py-6">
            Nenhum evento atribuído a você. 🎯
          </p>
        ) : (
          <div className="space-y-2">
            {myUpcomingEvents.map(ev => {
              const s = getEventStyle(ev);
              const prog = getProgress(ev.id);
              return (
                <div
                  key={ev.id}
                  onClick={() => navigate('/agenda')}
                  style={{ borderLeftColor: s.color }}
                  className="p-2.5 rounded-lg bg-[#121212] border border-gray-800 border-l-4 hover:bg-[#1a1a1a] transition cursor-pointer group"
                >
                  <p className="font-bold text-xs text-white truncate group-hover:text-ohmega-green transition">
                    {s.emoji} {ev.title}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5 capitalize">
                    {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                      day: 'numeric',
                      month: 'short',
                    })}
                    {ev.start_time && ` • ${fmtTime(ev.start_time)}`}
                  </p>
                  {prog && (
                    <div className="mt-1.5 w-full bg-gray-800 rounded-full h-1">
                      <div
                        className="h-1 rounded-full transition-all"
                        style={{ width: `${prog.pct}%`, backgroundColor: s.color }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

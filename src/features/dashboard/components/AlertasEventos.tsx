import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCheck } from 'lucide-react';
import { fmtTime, getEventStyle } from '../../agenda/eventos';
import type { EventoBase, EventoNaTela } from '../../agenda/types';

type Progresso = { done: number; total: number; pct: number } | null;

interface EventosEmAtrasoProps {
  /** Os eventos atrasados; o quadro mostra os 6 primeiros. */
  overdueList: EventoNaTela<EventoBase>[];
}

/** O quadro vermelho com os eventos em atraso. Não aparece quando não há nenhum. */
export function EventosEmAtraso({ overdueList }: EventosEmAtrasoProps) {
  const navigate = useNavigate();
  if (overdueList.length === 0) return null;
  return (
    <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-5 animate-fade-in-up">
      <div className="flex items-center gap-3 mb-4">
        <AlertCircle className="w-5 h-5 text-red-400" />
        <h4 className="font-bold text-red-400">Eventos em Atraso ({overdueList.length})</h4>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {overdueList.slice(0, 6).map(ev => {
          const s = getEventStyle(ev);
          return (
            <div
              key={ev.id}
              onClick={() => navigate('/agenda')}
              style={{ borderLeftColor: s.color }}
              className="p-3 rounded-xl bg-[#1a1a1a] border border-red-500/15 border-l-4 hover:bg-[#222] transition cursor-pointer"
            >
              <p className="font-bold text-sm text-white truncate">
                {s.emoji} {ev.title}
              </p>
              <p className="text-xs text-red-400 mt-1">
                {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ProximosEventosResumoProps {
  /** Os eventos de hoje em diante; o quadro mostra os 6 primeiros. */
  events: EventoBase[];
  getProgress: (evId: string) => Progresso;
}

/** "Próximos Eventos": os 6 que vêm a seguir, com o progresso de quem foi marcado. */
export function ProximosEventosResumo({ events, getProgress }: ProximosEventosResumoProps) {
  const navigate = useNavigate();
  if (events.length === 0) return null;
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-6 animate-fade-in-up">
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-2">
          <CheckCheck className="w-5 h-5 text-ohmega-green" />
          <h4 className="font-bold text-white">Próximos Eventos</h4>
        </div>
        <button
          onClick={() => navigate('/agenda')}
          className="text-xs text-gray-500 hover:text-ohmega-green transition"
        >
          Ver todos →
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {events.slice(0, 6).map(ev => {
          const s = getEventStyle(ev);
          const prog = getProgress(ev.id);
          return (
            <div
              key={ev.id}
              onClick={() => navigate('/agenda')}
              style={{ borderTopColor: s.color }}
              className="p-4 rounded-xl bg-[#121212] border border-gray-800 border-t-2 hover:bg-[#1a1a1a] transition cursor-pointer group"
            >
              <p className="font-bold text-sm text-white group-hover:text-ohmega-green transition truncate">
                {s.emoji} {ev.title}
              </p>
              <p className="text-xs text-gray-500 mt-1 capitalize">
                {new Date(ev.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
                {ev.start_time && ` • ${fmtTime(ev.start_time)}`}
              </p>
              {prog && (
                <div className="mt-2 w-full bg-gray-800 rounded-full h-1">
                  <div
                    className="h-1 rounded-full"
                    style={{ width: `${prog.pct}%`, backgroundColor: s.color }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

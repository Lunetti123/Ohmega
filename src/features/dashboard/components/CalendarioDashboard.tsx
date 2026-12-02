import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES, dayKey, getEventStyle, getMonthGrid } from '../../agenda/eventos';
import type { EventoBase, EventoNaTela } from '../../agenda/types';

interface CalendarioDashboardProps {
  /** O mês mostrado (só o ano e o mês importam). */
  currentDate: Date;
  onCurrentDateChange: (date: Date) => void;
  /** Eventos do mês, com repetições e eventos de projeto. */
  events: EventoNaTela<EventoBase>[];
}

/** Calendário do mês, só para consulta: clicar num dia abre a Agenda. */
export default function CalendarioDashboard({
  currentDate,
  onCurrentDateChange: setCurrentDate,
  events: allEvents,
}: CalendarioDashboardProps) {
  const navigate = useNavigate();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const { firstWeekday: fd, daysInMonth: dm } = getMonthGrid(year, month);
  const today = new Date();
  const isToday = (d: number) =>
    d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  const getDayEvs = (d: number) => {
    const ds = dayKey(year, month, d);
    return allEvents.filter(e => e.event_date === ds);
  };

  return (
    <div className="xl:col-span-2 bg-[#161616] border border-gray-800 rounded-2xl shadow-xl overflow-hidden">
      <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#1a1a1a]">
        <div>
          <h3 className="text-lg font-bold text-white">
            Agenda • {MONTH_NAMES[month]} {year}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">Clique num dia para abrir a Agenda.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all active:scale-90 hover:scale-105"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 bg-[#121212] border border-gray-700 rounded-lg text-xs font-bold hover:bg-gray-800 hover:text-ohmega-green transition-all"
          >
            Hoje
          </button>
          <button
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all active:scale-90 hover:scale-105"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 bg-[#121212] border-b border-gray-800">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
          <div
            key={d}
            className="py-2.5 text-center text-[10px] font-bold text-gray-600 uppercase tracking-wider border-r border-gray-800 last:border-0"
          >
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 auto-rows-[90px]">
        {Array.from({ length: fd }, (_, i) => (
          <div key={`e-${i}`} className="bg-[#0e0e0e] border-b border-r border-gray-800/30" />
        ))}
        {Array.from({ length: dm }, (_, i) => {
          const d = i + 1;
          const dayEvs = getDayEvs(d);
          return (
            <div
              key={d}
              onClick={() => navigate('/agenda')}
              className={[
                'p-1.5 border-b border-r border-gray-800/50 hover:bg-[#1e1e1e] transition-colors cursor-pointer flex flex-col group',
                isToday(d) ? 'bg-ohmega-green/5 ring-1 ring-inset ring-ohmega-green/30' : '',
              ].join(' ')}
            >
              <div
                className={`text-right text-xs mb-1 font-medium ${isToday(d) ? 'font-black text-ohmega-green' : 'text-gray-500'}`}
              >
                {d}
              </div>
              {dayEvs.slice(0, 2).map(ev => {
                const s = getEventStyle(ev);
                return (
                  <div
                    key={ev.id}
                    style={{ borderLeftColor: s.color, background: s.color + '18' }}
                    className="text-[9px] font-bold text-white/80 border-l-2 px-1 py-0.5 mb-0.5 rounded-r truncate"
                  >
                    {s.emoji} {ev.title}
                  </div>
                );
              })}
              {dayEvs.length > 2 && (
                <span className="text-[8px] text-gray-600 font-bold">+{dayEvs.length - 2}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

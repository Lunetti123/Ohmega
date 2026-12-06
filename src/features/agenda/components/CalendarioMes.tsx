import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MONTH_NAMES, dayKey, getEventStyle, getMonthGrid, isOverdue } from '../eventos';
import type { EventoAgenda, EventoNaTela } from '../types';

type Progresso = { done: number; total: number; pct: number } | null;

interface CalendarioMesProps {
  /** O mês mostrado (só o ano e o mês importam). */
  curDate: Date;
  onCurDateChange: (date: Date) => void;
  /** Todos os eventos do mês: repetições expandidas e eventos de projetos. */
  events: EventoNaTela<EventoAgenda>[];
  /** Aplica os filtros escolhidos a uma lista de eventos. */
  filtrar: (evs: EventoNaTela<EventoAgenda>[]) => EventoNaTela<EventoAgenda>[];
  selDate: string | null;
  onSelDateChange: (date: string | null) => void;
  todayStr: string;
  getProgress: (evId: string) => Progresso;
  /** Clicar num evento: abre os detalhes, ou o projeto quando é um evento de projeto. */
  onOpenEvent: (ev: EventoNaTela<EventoAgenda>) => void;
}

/** O mês em grade, com até 3 eventos por dia. Clicar num dia o seleciona. */
export default function CalendarioMes({
  curDate,
  onCurDateChange: setCurDate,
  events,
  filtrar,
  selDate,
  onSelDateChange: setSelDate,
  todayStr,
  getProgress,
  onOpenEvent,
}: CalendarioMesProps) {
  const yr = curDate.getFullYear();
  const mo = curDate.getMonth();
  const { firstWeekday: fd, daysInMonth: dm } = getMonthGrid(yr, mo);
  const today = new Date();
  const isToday = (d: number) =>
    d === today.getDate() && mo === today.getMonth() && yr === today.getFullYear();
  const getDayEvs = (d: number) => {
    const ds = dayKey(yr, mo, d);
    return events.filter(e => e.event_date === ds);
  };

  return (
    <div className="lg:col-span-3 bg-[#161616] border border-gray-800 rounded-2xl shadow-xl overflow-hidden">
      <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-[#1a1a1a]">
        <h3 className="text-lg font-bold">
          {MONTH_NAMES[mo]} {yr}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setCurDate(new Date(yr, mo - 1, 1))}
            className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all hover:scale-105 active:scale-90"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurDate(new Date())}
            className="px-3 py-1.5 bg-[#121212] border border-gray-700 rounded-lg text-xs font-bold hover:bg-gray-800 hover:text-ohmega-green transition"
          >
            Hoje
          </button>
          <button
            onClick={() => setCurDate(new Date(yr, mo + 1, 1))}
            className="p-2 bg-[#121212] border border-gray-700 rounded-lg hover:bg-gray-800 hover:text-ohmega-green transition-all hover:scale-105 active:scale-90"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[420px] grid grid-cols-7 bg-[#121212] border-b border-gray-800">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
            <div
              key={d}
              className="py-3 text-center text-[10px] font-bold text-gray-600 uppercase tracking-wider border-r border-gray-800 last:border-0"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="min-w-[420px] grid grid-cols-7 auto-rows-[80px] md:auto-rows-[110px]">
          {Array.from({ length: fd }, (_, i) => (
            <div key={`e${i}`} className="bg-[#0e0e0e] border-b border-r border-gray-800/30" />
          ))}
          {Array.from({ length: dm }, (_, i) => {
            const d = i + 1;
            const devs = filtrar(getDayEvs(d));
            const ds = dayKey(yr, mo, d);
            const sel = selDate === ds;
            return (
              <div
                key={d}
                onClick={() => setSelDate(ds === selDate ? null : ds)}
                className={[
                  'p-1.5 border-b border-r border-gray-800/50 hover:bg-[#1e1e1e] transition-colors cursor-pointer flex flex-col overflow-hidden',
                  isToday(d) ? 'bg-ohmega-green/5 ring-1 ring-inset ring-ohmega-green/30' : '',
                  sel ? 'bg-ohmega-green/10 ring-2 ring-inset ring-ohmega-green/50' : '',
                ].join(' ')}
              >
                <div className="flex justify-between items-center mb-0.5">
                  <span
                    className={`text-sm ${isToday(d) ? 'font-black text-ohmega-green' : 'text-gray-400 font-medium'}`}
                  >
                    {d}
                  </span>
                  {devs.length > 0 && (
                    <span className="text-[9px] text-gray-600 font-bold">{devs.length}</span>
                  )}
                </div>
                {devs.slice(0, 3).map(ev => {
                  const s = getEventStyle(ev);
                  const prog = getProgress(ev.id);
                  const overdue = isOverdue(ev, todayStr);
                  return (
                    <div
                      key={ev.id}
                      onClick={e => {
                        e.stopPropagation();
                        onOpenEvent(ev);
                      }}
                      style={{
                        borderLeftColor: overdue ? '#EF4444' : s.color,
                        background: (overdue ? '#EF4444' : s.color) + '18',
                      }}
                      className={`text-[10px] font-bold text-white/80 border-l-2 px-1 py-0.5 mb-0.5 rounded-r truncate hover:brightness-125 transition-all cursor-pointer active:scale-95 ${ev.status === 'concluido' || ev.status === 'cancelado' ? 'line-through opacity-50' : ''} ${ev._isProject ? 'italic' : ''}`}
                    >
                      {s.emoji} {ev.title}
                      {prog ? (
                        <span className="ml-1 text-[8px] opacity-60">{prog.pct}%</span>
                      ) : null}
                    </div>
                  );
                })}
                {devs.length > 3 && (
                  <span className="text-[9px] text-gray-500 font-bold">+{devs.length - 3}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {/* /overflow-x-auto */}
    </div>
  );
}

import {
  Calendar as CalendarIcon,
  CheckCheck,
  Clock,
  Edit2,
  MapPin,
  Repeat,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { CATS, fmtTime, getEventStyle, isOverdue } from '../eventos';
import type { EventoAgenda, EventoNaTela, MembroEvento, UsuarioAgenda } from '../types';
import { PRIORITIES, RECUR, STATUSES } from '../view';

interface DetalheEventoModalProps {
  ev: EventoNaTela<EventoAgenda>;
  /** Quem está marcado no evento. */
  members: MembroEvento[];
  progress: { done: number; total: number; pct: number } | null;
  /** Todas as contas, para mostrar o nome e o avatar de cada marcado. */
  allMembers: UsuarioAgenda[];
  currentUserId: string;
  todayStr: string;
  /** Quem criou o evento, admin e developer podem editar e apagar. */
  canEdit: boolean;
  onClose: () => void;
  onStatusChange: (evId: string, status: string) => void;
  onComplete: (evId: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Os detalhes de um evento: dados, status, responsáveis e as ações. */
export default function DetalheEventoModal({
  ev: viewEv,
  members: mems,
  progress: prog,
  allMembers,
  currentUserId,
  todayStr,
  canEdit,
  onClose,
  onStatusChange,
  onComplete,
  onEdit,
  onDelete,
}: DetalheEventoModalProps) {
  const s = getEventStyle(viewEv);
  const prio = PRIORITIES.find(p => p.key === (viewEv.priority ?? 'media'));
  const stat = STATUSES.find(x => x.key === (viewEv.status ?? 'pendente'));
  const overdue = isOverdue(viewEv, todayStr);

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Detalhes do evento"
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl">{s.emoji}</span>
                <h2
                  className={`text-2xl font-bold ${viewEv.status === 'concluido' ? 'line-through opacity-60' : ''}`}
                >
                  {viewEv.title}
                </h2>
              </div>
              <div className="flex gap-2 flex-wrap">
                <span
                  className="px-3 py-1 rounded-full text-xs font-bold border"
                  style={{
                    color: s.color,
                    borderColor: s.color + '50',
                    background: s.color + '15',
                  }}
                >
                  {CATS.find(c => c.key === viewEv.event_type)?.label ?? viewEv.event_type}
                </span>
                {prio && (
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-bold ${prio.c} bg-white/5 border border-white/10`}
                  >
                    {prio.label}
                  </span>
                )}
                {stat && (
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-bold ${stat.c} bg-white/5 border border-white/10`}
                  >
                    {stat.label}
                  </span>
                )}
                {viewEv.recurrence_type !== 'none' && (
                  <span className="px-2 py-1 rounded-full text-xs font-bold text-gray-400 bg-white/5 border border-white/10 flex items-center gap-1">
                    <Repeat className="w-3 h-3" />
                    {RECUR.find(r => r.key === viewEv.recurrence_type)?.label}
                  </span>
                )}
                {overdue && (
                  <span className="px-2 py-1 rounded-full text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20">
                    ⚠️ Atrasado
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition active:scale-90 ml-2"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {viewEv.description && (
            <p className="text-gray-300 mb-4 bg-[#121212] p-4 rounded-xl border border-gray-800">
              {viewEv.description}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
            <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
              <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1">
                <CalendarIcon className="w-3 h-3" />
                Data
              </div>
              <p className="text-white capitalize">
                {new Date(viewEv.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </p>
            </div>
            {viewEv.start_time && (
              <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
                <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1">
                  <Clock className="w-3 h-3" />
                  Horário
                </div>
                <p className="text-white">
                  {fmtTime(viewEv.start_time)}
                  {viewEv.end_time ? ` - ${fmtTime(viewEv.end_time)}` : ''}
                </p>
              </div>
            )}
            {viewEv.location && (
              <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
                <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1">
                  <MapPin className="w-3 h-3" />
                  Local
                </div>
                <p className="text-white">{viewEv.location}</p>
              </div>
            )}
            <div className="bg-[#121212] border border-gray-800 rounded-xl p-3">
              <div className="flex items-center gap-1 text-gray-500 text-xs font-bold mb-1">
                <UserIcon className="w-3 h-3" />
                Criado por
              </div>
              <p className="text-white">{viewEv.created_by_name}</p>
            </div>
          </div>

          {/* Status */}
          <div className="mb-4">
            <p className="text-xs text-gray-500 font-bold uppercase mb-2">Alterar Status</p>
            <div className="flex gap-2 flex-wrap">
              {STATUSES.map(st => (
                <button
                  key={st.key}
                  onClick={() => onStatusChange(viewEv.id, st.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 hover:scale-[1.03] ${(viewEv.status ?? 'pendente') === st.key ? `${st.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Membros */}
          {mems.length > 0 && (
            <div className="mb-4">
              <p className="text-xs text-gray-500 font-bold uppercase mb-2">Membros Responsáveis</p>
              {prog && (
                <div className="mb-3">
                  <div className="w-full bg-gray-800 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{ width: prog.pct + '%', backgroundColor: s.color }}
                    />
                  </div>
                  <span className="text-xs text-gray-500">
                    {prog.done}/{prog.total} concluídos ({prog.pct}%)
                  </span>
                </div>
              )}
              <div className="space-y-1">
                {mems.map(m => {
                  const user = allMembers.find(u => u.id === m.user_id);
                  return (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 p-2 rounded-xl bg-[#121212] border border-gray-800"
                    >
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-xs font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
                        {user?.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user?.name ?? 'Avatar'}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (user?.name?.charAt(0).toUpperCase() ?? '?')
                        )}
                      </div>
                      <span
                        className={`flex-1 text-sm font-medium ${m.completed ? 'line-through text-gray-500' : 'text-white'}`}
                      >
                        {user?.name ?? 'Membro'}
                      </span>
                      {m.completed && (
                        <span className="text-[10px] text-green-400 flex items-center gap-1">
                          <CheckCheck className="w-3 h-3" />
                          Concluído
                        </span>
                      )}
                      {m.user_id === currentUserId && (
                        <button
                          onClick={() => onComplete(viewEv.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all active:scale-95 ${m.completed ? 'text-gray-400 border-gray-700 hover:text-white' : 'text-ohmega-green border-ohmega-green/30 hover:bg-ohmega-green/10'}`}
                        >
                          {m.completed ? 'Desmarcar' : 'Concluir ✓'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ações */}
          {canEdit && (
            <div className="flex gap-3 mt-2">
              <button
                onClick={onEdit}
                className="flex-1 flex items-center justify-center gap-2 bg-blue-500/10 text-blue-400 border border-blue-500/30 py-2.5 rounded-xl font-bold hover:bg-blue-500/20 transition-all active:scale-95"
              >
                <Edit2 className="w-4 h-4" />
                Editar
              </button>
              <button
                onClick={onDelete}
                className="flex-1 flex items-center justify-center gap-2 bg-red-500/10 text-red-500 border border-red-500/30 py-2.5 rounded-xl font-bold hover:bg-red-500/20 transition-all active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                Apagar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

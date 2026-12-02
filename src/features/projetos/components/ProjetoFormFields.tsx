import { UserCheck } from 'lucide-react';
import type { ProjetoForm } from '../../../lib/schemas';
import type { UsuarioRevisor } from '../types';
import { COLORS, PRIORITIES, STATUSES, getFormOptions, getTypeCfg } from '../view';

interface ProjetoFormFieldsProps {
  form: ProjetoForm;
  onChange: (form: ProjetoForm) => void;
  /** Contas aprovadas, para escolher o revisor ou orientador. */
  users: UsuarioRevisor[];
}

/** Os campos do projeto, iguais para criar e editar. O tipo escolhido decide quais aparecem. */
export default function ProjetoFormFields({
  form: f,
  onChange: setF,
  users,
}: ProjetoFormFieldsProps) {
  const ty = getTypeCfg(f.type);
  const {
    showDates,
    showHours,
    showReviewer,
    showStatus,
    reviewerLabel,
    reviewerNone,
    endDateLabel,
    titlePlaceholderArticle,
  } = getFormOptions(f.type);

  return (
    <div className="space-y-5">
      {/* Preview live */}
      <div className="rounded-xl overflow-hidden border border-gray-700">
        <div className="h-2" style={{ backgroundColor: f.cover_color }} />
        <div className="px-4 py-3 bg-[#121212] flex items-center gap-3">
          <span className="text-2xl">{ty.emoji}</span>
          <div>
            <p className="font-bold text-white text-sm">{f.title || `Novo ${ty.label}`}</p>
            <p className="text-[10px] text-gray-500">{ty.desc}</p>
          </div>
        </div>
      </div>

      <input
        type="text"
        value={f.title}
        onChange={e => setF({ ...f, title: e.target.value })}
        placeholder={`Nome d${titlePlaceholderArticle} ${ty.label} *`}
        autoFocus
        className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-white"
      />

      <textarea
        value={f.description}
        onChange={e => setF({ ...f, description: e.target.value })}
        placeholder="Descrição (opcional)"
        rows={2}
        className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none text-white"
      />

      {/* Prioridade */}
      <div>
        <label className="text-xs font-semibold text-gray-400 mb-2 block">Prioridade</label>
        <div className="flex gap-2">
          {PRIORITIES.map(p => (
            <button
              key={p.key}
              type="button"
              onClick={() => setF({ ...f, priority: p.key })}
              className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${f.priority === p.key ? `${p.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Status (só projeto/pesquisa) */}
      {showStatus && (
        <div>
          <label className="text-xs font-semibold text-gray-400 mb-2 block">Status</label>
          <div className="grid grid-cols-2 gap-2">
            {STATUSES.map(s => (
              <button
                key={s.key}
                type="button"
                onClick={() => setF({ ...f, status: s.key })}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all active:scale-95 ${f.status === s.key ? `${s.color} ${s.bg} ${s.border}` : 'bg-[#161616] border-gray-800 text-gray-400 hover:border-gray-600'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Datas */}
      <div className={showDates ? 'grid grid-cols-2 gap-3' : ''}>
        {showDates && (
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-1 block">Início</label>
            <input
              type="date"
              value={f.start_date}
              onChange={e => setF({ ...f, start_date: e.target.value })}
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none transition"
            />
          </div>
        )}
        <div>
          <label className="text-xs font-semibold text-gray-400 mb-1 block">{endDateLabel}</label>
          <input
            type="date"
            value={f.end_date}
            onChange={e => setF({ ...f, end_date: e.target.value })}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none transition"
          />
        </div>
      </div>

      {/* Horas (projeto/pesquisa) */}
      {showHours && (
        <div>
          <label className="text-xs font-semibold text-gray-400 mb-1 block">Horas estimadas</label>
          <input
            type="number"
            min={0}
            step={0.5}
            value={f.estimated_hours}
            onChange={e => setF({ ...f, estimated_hours: e.target.value })}
            placeholder="Ex: 40"
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-2.5 text-white focus:border-ohmega-green outline-none transition"
          />
        </div>
      )}

      {/* Revisor / Orientador */}
      {showReviewer && (
        <div>
          <label className="text-xs font-semibold text-gray-400 mb-1 block flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            {reviewerLabel}
          </label>
          <select
            value={f.reviewer_id}
            onChange={e => {
              const user = users.find(u => u.id === e.target.value);
              setF({ ...f, reviewer_id: e.target.value, reviewer_name: user?.name ?? '' });
            }}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none"
          >
            <option value="">Sem {reviewerNone}</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Cor */}
      <div>
        <label className="text-xs font-semibold text-gray-400 mb-2 block">Cor do card</label>
        <div className="flex gap-2 flex-wrap">
          {COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setF({ ...f, cover_color: c })}
              className={`w-8 h-8 rounded-full transition-all hover:scale-125 active:scale-95 ${f.cover_color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1e1e1e] scale-110' : ''}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

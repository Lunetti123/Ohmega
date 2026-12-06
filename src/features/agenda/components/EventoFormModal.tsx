import { AlertTriangle, Check, Repeat, Search, Users as UsersIcon, X } from 'lucide-react';
import { CATS } from '../eventos';
import type { EventoForm, UsuarioAgenda } from '../types';
import { COLORS, EMOJIS, PRIORITIES, RECUR, STATUSES } from '../view';

interface EventoFormModalProps {
  title: string;
  form: EventoForm;
  setForm: (form: EventoForm) => void;
  saving: boolean;
  allMembers: UsuarioAgenda[];
  /** As contas que passam pela busca de responsável. */
  filtMembers: UsuarioAgenda[];
  memberSearch: string;
  setMemberSearch: (value: string) => void;
  showEmoji: boolean;
  setShowEmoji: (show: boolean) => void;
  showColor: boolean;
  setShowColor: (show: boolean) => void;
  toggleMember: (uid: string) => void;
  toggleAll: () => void;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  isEdit?: boolean;
}

/** O formulário de evento, igual para criar e editar. */
export default function EventoFormModal({
  title,
  form,
  setForm,
  saving,
  allMembers,
  filtMembers,
  memberSearch,
  setMemberSearch,
  showEmoji,
  setShowEmoji,
  showColor,
  setShowColor,
  toggleMember,
  toggleAll,
  onClose,
  onSubmit,
  submitLabel,
  isEdit = false,
}: EventoFormModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="agenda-form-title"
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center sticky top-0 bg-[#1e1e1e] z-10">
          <h2 id="agenda-form-title" className="text-xl font-bold">
            {form.custom_emoji || '📌'} {title}
          </h2>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="text-gray-400 hover:text-white transition active:scale-90"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <input
            type="text"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="Título do evento *"
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition"
          />

          <div className="grid grid-cols-4 gap-1.5">
            {CATS.map(c => (
              <button
                key={c.key}
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    event_type: c.key,
                    custom_emoji: form.custom_emoji || c.emoji,
                    custom_color: form.custom_color || c.color,
                  })
                }
                className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all active:scale-95 ${form.event_type === c.key ? 'ring-2 ring-ohmega-green bg-[#121212]' : 'bg-[#161616] border-gray-800 hover:border-gray-600'}`}
                style={form.event_type === c.key ? { borderColor: c.color, color: c.color } : {}}
              >
                <span>{c.emoji}</span>
                <span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Emoji</label>
              <button
                type="button"
                onClick={() => {
                  setShowEmoji(!showEmoji);
                  setShowColor(false);
                }}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-left flex items-center gap-2 hover:border-gray-500 transition active:scale-95"
              >
                <span className="text-xl">{form.custom_emoji || '📌'}</span>
                <span className="text-gray-400 text-sm">Trocar</span>
              </button>
              {showEmoji && (
                <div className="absolute top-full left-0 mt-1 bg-[#1e1e1e] border border-gray-700 rounded-2xl p-3 shadow-2xl z-20 w-[260px]">
                  <div className="grid grid-cols-8 gap-1">
                    {EMOJIS.map(em => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          setForm({ ...form, custom_emoji: em });
                          setShowEmoji(false);
                        }}
                        className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-700 transition text-base hover:scale-125 active:scale-95"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="relative">
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Cor</label>
              <button
                type="button"
                onClick={() => {
                  setShowColor(!showColor);
                  setShowEmoji(false);
                }}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-left flex items-center gap-2 hover:border-gray-500 transition active:scale-95"
              >
                <div
                  className="w-6 h-6 rounded-full border-2 border-white/20"
                  style={{ backgroundColor: form.custom_color }}
                />
                <span className="text-gray-400 text-sm">Trocar</span>
              </button>
              {showColor && (
                <div className="absolute top-full right-0 mt-1 bg-[#1e1e1e] border border-gray-700 rounded-2xl p-3 shadow-2xl z-20 w-[220px]">
                  <div className="grid grid-cols-8 gap-1.5">
                    {COLORS.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setForm({ ...form, custom_color: c });
                          setShowColor(false);
                        }}
                        className={`w-6 h-6 rounded-full transition hover:scale-125 active:scale-95 ${form.custom_color === c ? 'ring-2 ring-white scale-110' : ''}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <textarea
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="Descrição (opcional)"
            rows={2}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none"
          />

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Data *</label>
              <input
                type="date"
                value={form.event_date}
                onChange={e => setForm({ ...form, event_date: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Início</label>
              <input
                type="time"
                value={form.start_time}
                onChange={e => setForm({ ...form, start_time: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Fim</label>
              <input
                type="time"
                value={form.end_time}
                onChange={e => setForm({ ...form, end_time: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white"
              />
            </div>
          </div>

          <input
            type="text"
            value={form.location}
            onChange={e => setForm({ ...form, location: e.target.value })}
            placeholder="📍 Local (opcional)"
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Prioridade</label>
              <div className="flex gap-2">
                {PRIORITIES.map(p => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setForm({ ...form, priority: p.key })}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.priority === p.key ? `${p.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Status</label>
              <select
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:border-ohmega-green outline-none transition"
              >
                {STATUSES.map(s => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Recorrência */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4">
            <label className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-1 block">
              <Repeat className="w-3 h-3" />
              Repetição
            </label>
            <div className="flex gap-2 flex-wrap">
              {RECUR.map(r => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setForm({ ...form, recurrence_type: r.key })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.recurrence_type === r.key ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'bg-[#121212] border-gray-800 text-gray-400 hover:border-gray-600'}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            {form.recurrence_type !== 'none' && (
              <div className="mt-3 flex items-center gap-2">
                <label className="text-xs text-gray-500 flex-shrink-0">Repetir até:</label>
                <input
                  type="date"
                  value={form.recurrence_end_date}
                  onChange={e => setForm({ ...form, recurrence_end_date: e.target.value })}
                  className="bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition"
                />
              </div>
            )}
          </div>

          {/* Membros */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4">
            <div className="flex justify-between items-center mb-3">
              <label className="text-xs font-semibold text-gray-400 flex items-center gap-1">
                <UsersIcon className="w-3 h-3" />
                Membros Responsáveis ({form.selectedMembers.length})
              </label>
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs text-ohmega-green hover:underline font-bold"
              >
                {form.selectedMembers.length === allMembers.length
                  ? 'Desmarcar todos'
                  : 'Marcar todos'}
              </button>
            </div>
            <div className="relative mb-2">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={memberSearch}
                onChange={e => setMemberSearch(e.target.value)}
                placeholder="Buscar membro..."
                className="w-full bg-[#121212] border border-gray-700 rounded-xl pl-9 pr-4 py-2 text-sm focus:border-ohmega-green outline-none transition"
              />
            </div>
            <div className="max-h-[150px] overflow-y-auto space-y-1">
              {filtMembers.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMember(m.id)}
                  className={`flex items-center gap-3 w-full p-2 rounded-xl text-left transition-all active:scale-[0.98] ${form.selectedMembers.includes(m.id) ? 'bg-ohmega-green/10 border border-ohmega-green/30' : 'bg-[#121212] border border-transparent hover:border-gray-700'}`}
                >
                  <div
                    className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition ${form.selectedMembers.includes(m.id) ? 'bg-ohmega-green border-ohmega-green' : 'border-gray-600'}`}
                  >
                    {form.selectedMembers.includes(m.id) && (
                      <Check className="w-3 h-3 text-ohmega-dark" />
                    )}
                  </div>
                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[10px] font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
                    {m.avatar_url ? (
                      <img
                        src={m.avatar_url}
                        alt={m.name ?? 'Avatar'}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (m.name?.charAt(0).toUpperCase() ?? '?')
                    )}
                  </div>
                  <span className="text-sm font-medium truncate">{m.name ?? m.email}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Notificações */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl p-4">
            <label className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-1 block">
              <AlertTriangle className="w-3 h-3" />
              Notificações (E-mail)
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition">
                <input
                  type="checkbox"
                  checked={form.notify_1w}
                  onChange={e => setForm({ ...form, notify_1w: e.target.checked })}
                  className="accent-ohmega-green w-4 h-4"
                />
                1 semana antes
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer hover:text-white transition">
                <input
                  type="checkbox"
                  checked={form.notify_1d}
                  onChange={e => setForm({ ...form, notify_1d: e.target.checked })}
                  className="accent-ohmega-green w-4 h-4"
                />
                1 dia antes
              </label>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-[#121212] border border-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase font-bold mb-2 tracking-wider">Preview</p>
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                style={{ backgroundColor: (form.custom_color ?? '#6B7280') + '20' }}
              >
                {form.custom_emoji ?? '📌'}
              </div>
              <div>
                <p className="font-bold">{form.title || 'Título'}</p>
                <p className="text-xs text-gray-500">
                  {form.event_date
                    ? new Date(form.event_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })
                    : 'Sem data'}
                  {form.start_time && ` • ${form.start_time}`}
                  {form.recurrence_type !== 'none' &&
                    ` • ${RECUR.find(r => r.key === form.recurrence_type)?.label}`}
                  {form.selectedMembers.length > 0 && ` • ${form.selectedMembers.length} membro(s)`}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={onSubmit}
            disabled={saving || !form.title || !form.event_date}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.35)] transition-all disabled:opacity-50 active:scale-[0.98] text-base"
          >
            {saving
              ? isEdit
                ? 'Salvando...'
                : 'Criando na fé... ⚡'
              : `${submitLabel} ${form.custom_emoji ?? '📌'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

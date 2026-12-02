import { Megaphone, Pin, X } from 'lucide-react';
import type { ComunicadoForm } from '../../../lib/schemas';
import { TYPES } from '../view';

interface NovoComunicadoModalProps {
  form: ComunicadoForm;
  onChange: (form: ComunicadoForm) => void;
  /** Só a gestão pode fixar no topo. */
  canManage: boolean;
  saving: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

export default function NovoComunicadoModal({
  form,
  onChange: setForm,
  canManage,
  saving,
  onSubmit,
  onClose,
}: NovoComunicadoModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="comunicado-modal-title"
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 id="comunicado-modal-title" className="text-xl font-bold flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-ohmega-green" />
            Novo Comunicado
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
            placeholder="Título do comunicado *"
            autoFocus
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition"
          />

          {/* Tipo */}
          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">Tipo</label>
            <div className="flex gap-3">
              {TYPES.map(t => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setForm({ ...form, type: t.key })}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.type === t.key ? `${t.text} ${t.bg} ${t.border}` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={form.body}
            onChange={e => setForm({ ...form, body: e.target.value })}
            placeholder="Corpo do comunicado (opcional — pode usar quebras de linha)"
            rows={4}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none"
          />

          {canManage && (
            <label className="flex items-center gap-3 cursor-pointer hover:text-white transition text-gray-300 text-sm">
              <input
                type="checkbox"
                checked={form.is_pinned}
                onChange={e => setForm({ ...form, is_pinned: e.target.checked })}
                className="accent-ohmega-green w-4 h-4"
              />
              <Pin className="w-4 h-4 text-ohmega-green" />
              Fixar no topo da lista
            </label>
          )}

          <button
            onClick={onSubmit}
            disabled={saving || !form.title}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? 'Publicando...' : 'Publicar Comunicado 📢'}
          </button>
        </div>
      </div>
    </div>
  );
}

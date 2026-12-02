import type { ChangeEvent, Dispatch, SetStateAction } from 'react';
import { Loader2, Trash2, UploadCloud, X } from 'lucide-react';
import type { ItemForm } from '../types';
import { STATES } from '../view';

interface ItemModalProps {
  /** Editando um item que já existe (e não criando um novo). */
  editing: boolean;
  form: ItemForm;
  setForm: Dispatch<SetStateAction<ItemForm>>;
  saving: boolean;
  onSubmit: () => void;
  onClose: () => void;
  onPhotoUpload: (e: ChangeEvent<HTMLInputElement>) => void;
}

export default function ItemModal({
  editing: editItem,
  form,
  setForm,
  saving,
  onSubmit,
  onClose,
  onPhotoUpload,
}: ItemModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="almoxarifado-modal-title"
    >
      <div
        className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 id="almoxarifado-modal-title" className="text-xl font-bold">
            {editItem ? '✏️ Editar Item' : '📦 Novo Item'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="text-gray-400 hover:text-white transition active:scale-90"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="flex gap-4 max-w-full">
            {form.photo_url && (
              <div className="w-16 h-16 rounded-xl flex-shrink-0 bg-black overflow-hidden border border-gray-700 relative group">
                <img src={form.photo_url} alt="Item" className="w-full h-full object-cover" />
                <button
                  onClick={() => setForm(f => ({ ...f, photo_url: '' }))}
                  className="absolute inset-0 bg-red-500/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                >
                  <Trash2 className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
            <label className="flex-1 border-2 border-dashed border-gray-700 rounded-xl bg-[#121212] hover:border-ohmega-green/50 hover:bg-[#1a1a1a] transition cursor-pointer flex flex-col items-center justify-center py-4 relative">
              <input
                type="file"
                accept="image/*"
                onChange={onPhotoUpload}
                className="hidden"
                disabled={form.uploading}
              />
              {form.uploading ? (
                <Loader2 className="w-5 h-5 text-ohmega-green animate-spin" />
              ) : (
                <UploadCloud className="w-5 h-5 text-gray-500" />
              )}
              <span className="text-[10px] text-gray-400 font-bold uppercase mt-1">
                {form.uploading ? 'Carregando' : form.photo_url ? 'Trocar Foto' : 'Adicionar Foto'}
              </span>
            </label>
          </div>

          <input
            type="text"
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder="Nome do item *"
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-sm"
          />
          <textarea
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="Descrição (opcional)"
            rows={2}
            className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none text-sm"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Quantidade</label>
              <input
                type="number"
                min={0}
                value={form.quantity}
                onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 block">Localização</label>
              <input
                type="text"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
                placeholder="Ex: Gaveta 3"
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-400 mb-2 block">Estado</label>
            <div className="grid grid-cols-2 gap-2">
              {STATES.map(s => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setForm({ ...form, state: s.key })}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${form.state === s.key ? `${s.color} ${s.bg} ${s.border}` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onSubmit}
            disabled={saving || !form.name || form.uploading}
            className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? 'Salvando...' : editItem ? 'Salvar Alterações ✏️' : 'Adicionar Item 📦'}
          </button>
        </div>
      </div>
    </div>
  );
}

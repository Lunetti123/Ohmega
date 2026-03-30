import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface ConfirmDeleteWithInputProps {
  open: boolean;
  title: string;
  message: string;
  confirmationText: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDeleteWithInput({
  open, title, message, confirmationText, confirmLabel = 'Apagar', onConfirm, onCancel,
}: ConfirmDeleteWithInputProps) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (open) setInputValue('');
  }, [open]);

  if (!open) return null;

  const isMatch = inputValue.trim() === confirmationText;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[200] p-4" onClick={onCancel} role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <h2 id="confirm-dialog-title" className="text-lg font-bold text-white">{title}</h2>
          </div>
          <button onClick={onCancel} aria-label="Fechar" className="text-gray-400 hover:text-white transition active:scale-90">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-400 leading-relaxed">{message}</p>

          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4 space-y-3">
            <p className="text-xs text-gray-400 leading-relaxed">
              Para confirmar, digite{' '}
              <span className="font-bold text-white bg-gray-800 px-1.5 py-0.5 rounded font-mono">{confirmationText}</span>{' '}
              abaixo:
            </p>
            <input
              id="confirm-delete-input"
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && isMatch && onConfirm()}
              placeholder={confirmationText}
              aria-label={`Digite ${confirmationText} para confirmar`}
              autoFocus
              className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-2.5 text-sm font-mono focus:border-red-500 outline-none transition text-white placeholder-gray-700"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-400 font-bold text-sm hover:bg-gray-800 transition active:scale-95">
              Cancelar
            </button>
            <button
              onClick={onConfirm}
              disabled={!isMatch}
              className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-400 transition disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

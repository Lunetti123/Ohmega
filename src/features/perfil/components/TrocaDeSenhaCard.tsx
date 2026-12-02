import { Lock } from 'lucide-react';

interface TrocaDeSenhaCardProps {
  open: boolean;
  onToggle: () => void;
  newPassword: string;
  onNewPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
  message: string;
  isError: boolean;
  saving: boolean;
  onSubmit: () => void;
}

/** Seção que abre e fecha para trocar a senha. */
export default function TrocaDeSenhaCard({
  open,
  onToggle,
  newPassword,
  onNewPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  message,
  isError,
  saving,
  onSubmit,
}: TrocaDeSenhaCardProps) {
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl p-8 shadow-xl">
      <button type="button" onClick={onToggle} className="w-full flex items-center justify-between">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Lock className="w-5 h-5 text-yellow-500" />
          Trocar Senha Ultra Secreta 🤫
        </h3>
        <span className="text-gray-400 text-sm">{open ? '▲ Fechar' : '▼ Expandir'}</span>
      </button>

      {open && (
        <div className="mt-6 space-y-4">
          <p className="text-gray-400 text-sm">
            Quer mudar a senha? Bota uma nova aí embaixo. A gente guarda com carinho (e
            criptografia). 🔐
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="password"
              value={newPassword}
              onChange={e => onNewPasswordChange(e.target.value)}
              placeholder="Nova senha maneira"
              className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-yellow-500 outline-none transition"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={e => onConfirmPasswordChange(e.target.value)}
              placeholder="Confirma a senha (sem olhar pra cima 😁)"
              className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-yellow-500 outline-none transition"
            />
          </div>

          {message && (
            <div
              className={`text-sm text-center p-3 rounded font-medium border ${isError ? 'bg-red-900/20 text-red-500 border-red-500/30' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30'}`}
            >
              {message}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onSubmit}
              disabled={saving}
              className="flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-400 transition"
            >
              <Lock className="w-5 h-5" />
              {saving ? 'Trocando...' : 'Confirmar Nova Senha'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import type { FormEvent } from 'react';
import { CalendarDays, Mail, Save, Shield, User as UserIcon } from 'lucide-react';

interface PerfilFormProps {
  name: string;
  onNameChange: (value: string) => void;
  email: string;
  roleLabel: string;
  joinedProjectAt: string;
  onJoinedChange: (value: string) => void;
  message: string;
  isError: boolean;
  saving: boolean;
  onSubmit: (e: FormEvent) => void;
}

/** "Informações Pessoais": nome e data de entrada se editam; e-mail e cargo só aparecem. */
export default function PerfilForm({
  name,
  onNameChange,
  email,
  roleLabel,
  joinedProjectAt,
  onJoinedChange,
  message,
  isError,
  saving,
  onSubmit,
}: PerfilFormProps) {
  return (
    <form
      id="profile-form"
      onSubmit={onSubmit}
      className="bg-[#161616] border border-gray-800 rounded-2xl p-8 shadow-xl mb-8"
    >
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
        <UserIcon className="w-5 h-5 text-ohmega-green" />
        Informações Pessoais
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-300">Como a galera te chama? 🎤</label>
          <input
            type="text"
            value={name}
            onChange={e => onNameChange(e.target.value)}
            placeholder="Seu nome maneiro"
            className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-ohmega-green outline-none transition"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
            <Mail className="w-4 h-4" /> E-mail Conectado
          </label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed"
          />
          <p className="text-xs text-gray-600">
            O e-mail não pode ser alterado. Ele é a chave da sua conta.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
            <Shield className="w-4 h-4" /> Cargo no Sistema
          </label>
          <input
            type="text"
            value={roleLabel}
            disabled
            className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 text-gray-400 cursor-not-allowed"
          />
          <p className="text-xs text-gray-600">
            Só um Administrador ou Desenvolvedor pode alterar cargos.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-300 flex items-center gap-2">
            <CalendarDays className="w-4 h-4" /> Quando você entrou no projeto? 📅
          </label>
          <input
            type="date"
            value={joinedProjectAt}
            onChange={e => onJoinedChange(e.target.value)}
            className="w-full bg-[#121212] border border-gray-700 rounded-lg px-4 py-3 focus:border-ohmega-green outline-none transition text-white"
          />
          <p className="text-xs text-gray-600">
            Coloque a data (ou o mês/ano) que você começou a fazer parte da equipe.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`mt-6 text-sm text-center p-3 rounded font-medium border ${isError ? 'bg-red-900/20 text-red-500 border-red-500/30' : 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30'}`}
        >
          {message}
        </div>
      )}

      <div className="pt-6 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-6 py-3 rounded-lg font-bold hover:bg-emerald-400 hover:shadow-[0_0_15px_rgba(0,255,163,0.3)] transition"
        >
          <Save className="w-5 h-5" />
          {saving ? 'Salvando...' : 'Salvar Alterações'}
        </button>
      </div>
    </form>
  );
}

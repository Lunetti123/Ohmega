import { WifiOff, RefreshCw, LogOut } from 'lucide-react';

interface AuthErrorScreenProps {
  message: string;
  onRetry: () => void;
  onBackToLogin: () => void;
}

export default function AuthErrorScreen({
  message,
  onRetry,
  onBackToLogin,
}: AuthErrorScreenProps) {
  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#1a1a1a] border border-amber-500/30 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 mx-auto rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
          <WifiOff className="w-7 h-7 text-amber-400" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white">Falha ao conectar ao servidor</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{message}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onRetry}
            className="flex-1 min-h-[44px] flex items-center justify-center gap-2 bg-ohmega-green text-ohmega-dark font-bold rounded-xl px-4 py-3 hover:bg-emerald-400 transition active:scale-95"
          >
            <RefreshCw className="w-4 h-4" />
            Tentar novamente
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="flex-1 min-h-[44px] flex items-center justify-center gap-2 bg-[#121212] border border-gray-700 text-gray-300 font-semibold rounded-xl px-4 py-3 hover:border-gray-500 hover:text-white transition active:scale-95"
          >
            <LogOut className="w-4 h-4" />
            Voltar ao Login
          </button>
        </div>
      </div>
    </div>
  );
}

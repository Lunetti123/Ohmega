import { useNavigate } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#121212] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-2">
          <p className="text-ohmega-green font-mono text-5xl font-black tracking-widest">404</p>
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-yellow-400" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mt-4">Página não encontrada</h1>
          <p className="text-gray-400 text-sm">
            O endereço que você acessou não existe ou foi movido.
          </p>
        </div>

        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-2 px-6 py-3 bg-ohmega-green text-ohmega-dark font-bold rounded-xl hover:bg-emerald-400 transition-all active:scale-95"
        >
          <Home className="w-4 h-4" />
          Voltar ao início
        </button>

        <p className="text-gray-800 text-xs font-mono">Ohmega · UFMT</p>
      </div>
    </div>
  );
}

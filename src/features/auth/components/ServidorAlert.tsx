import { RefreshCw, WifiOff } from 'lucide-react';
import type { ConnectivityStatus } from '../../../lib/supabase';

interface ServidorAlertProps {
  status: ConnectivityStatus;
  checking: boolean;
  onRetry: () => void;
}

/** Aviso de que o servidor de login não está acessível (ou não está configurado), com o botão de testar de novo. */
export default function ServidorAlert({
  status: serverStatus,
  checking: checkingServer,
  onRetry,
}: ServidorAlertProps) {
  return (
    <div
      role="alert"
      className="mt-6 space-y-3 rounded-control border border-warn/40 bg-warn-bg p-4 text-xs text-warn"
    >
      <div className="flex items-start gap-2.5">
        <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-bold">
            {serverStatus.reason === 'not_configured'
              ? 'Servidor Supabase não configurado'
              : 'Servidor de login inacessível'}
          </p>
          <p className="leading-relaxed">
            {serverStatus.reason === 'not_configured'
              ? serverStatus.detail
              : 'Não foi possível alcançar o Supabase. Verifique sua conexão ou se o projeto gratuito foi pausado por inatividade no painel do Supabase.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={checkingServer}
        className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-control border border-warn/50 text-xs font-bold transition-colors duration-150 hover:bg-warn/10 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${checkingServer ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        {checkingServer ? 'Testando conexão...' : 'Testar conexão novamente'}
      </button>
    </div>
  );
}

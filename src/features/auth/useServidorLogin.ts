import { useCallback, useEffect, useState } from 'react';
import { checkSupabaseConnectivity, type ConnectivityStatus } from '../../lib/supabase';

/**
 * Estado do servidor de login: confere uma vez ao abrir a tela, e `runHealthCheck` confere de novo
 * (no botão "Testar conexão novamente" e depois de uma falha de rede).
 */
export function useServidorLogin() {
  const [serverStatus, setServerStatus] = useState<ConnectivityStatus | null>(null);
  const [checkingServer, setCheckingServer] = useState(false);

  const runHealthCheck = useCallback(async () => {
    setCheckingServer(true);
    const status = await checkSupabaseConnectivity();
    setServerStatus(status);
    setCheckingServer(false);
    return status;
  }, []);

  useEffect(() => {
    let active = true;
    checkSupabaseConnectivity().then(status => {
      if (active) setServerStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  return { serverStatus, checkingServer, runHealthCheck };
}

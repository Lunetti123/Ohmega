import { useEffect, useState } from 'react';
import { getReadIds, markAllRead, markLastSeenNow, markRead } from './leitura';
import type { Comunicado } from './types';

/** Tempo na página até a lista inteira contar como lida. */
const READ_AFTER_MS = 2000;

/** Quais comunicados já foram lidos. A lista toda vira lida depois de 2 s na página. */
export function useLeituraComunicados(items: Comunicado[]) {
  const [readIds, setReadIds] = useState<Set<string>>(getReadIds);

  // Marcar como lido após 2s na página
  useEffect(() => {
    if (items.length === 0) return;
    const timer = setTimeout(() => {
      markAllRead(items.map(i => i.id));
      setReadIds(getReadIds());
      markLastSeenNow();
    }, READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [items]);

  const handleMarkRead = (id: string) => {
    markRead(id);
    setReadIds(getReadIds());
  };

  return { readIds, handleMarkRead };
}

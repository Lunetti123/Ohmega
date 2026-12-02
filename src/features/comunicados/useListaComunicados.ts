import { useCallback, useEffect, useState } from 'react';
import type { DbResponse } from '../../lib/db';
import { PAGE_SIZE, listComunicados, listMoreComunicados, subscribeToComunicados } from './api';
import type { Comunicado } from './types';
import { addRealtimeComunicado, appendMore } from './view';

/**
 * A lista de comunicados: primeira página, "carregar mais" e as mudanças ao vivo. `reload` busca
 * a primeira página de novo (depois de fixar ou desafixar, e quando alguém edita um comunicado).
 */
export function useListaComunicados() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Comunicado[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const apply = useCallback(({ data, error }: DbResponse<Comunicado[]>) => {
    if (error) {
      console.warn('Tabela comunicados não encontrada.');
      setItems([]);
      setHasMore(false);
    } else {
      setItems(data ?? []);
      setHasMore((data?.length ?? 0) === PAGE_SIZE);
    }
    setLoading(false);
  }, []);

  const reload = useCallback(async () => {
    apply(await listComunicados());
  }, [apply]);

  useEffect(() => {
    listComunicados().then(apply);
  }, [apply]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    const { data } = await listMoreComunicados(items.length);
    if (data) {
      setItems(prev => appendMore(prev, data));
      setHasMore(data.length === PAGE_SIZE);
    }
    setLoadingMore(false);
  }, [items.length]);

  // Realtime: novos comunicados aparecem ao vivo
  useEffect(
    () =>
      subscribeToComunicados({
        onInsert: item => setItems(prev => addRealtimeComunicado(prev, item)),
        onDelete: id => setItems(prev => prev.filter(i => i.id !== id)),
        onUpdate: reload,
      }),
    [reload],
  );

  return { loading, items, hasMore, loadingMore, loadMore, reload };
}

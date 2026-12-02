import { useCallback, useEffect, useState } from 'react';
import type { DbResponse } from '../../lib/db';
import { listItems } from './api';
import type { ItemEstoque } from './types';

/**
 * Carrega os itens do almoxarifado. `setItems` deixa as ações atualizarem a lista na hora (antes
 * da resposta do servidor) e `reload` busca tudo de novo para desfazer quando algo dá errado.
 */
export function useItensEstoque() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ItemEstoque[]>([]);

  const apply = useCallback(({ data, error }: DbResponse<ItemEstoque[]>) => {
    if (error) {
      console.warn('Tabela inventory_items não encontrada. Crie-a no Supabase.');
      setItems([]);
    } else {
      setItems(data ?? []);
    }
    setLoading(false);
  }, []);

  const reload = useCallback(async () => {
    apply(await listItems());
  }, [apply]);

  useEffect(() => {
    listItems().then(apply);
  }, [apply]);

  return { loading, items, setItems, reload };
}

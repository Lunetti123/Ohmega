import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

interface CRUDState<T> {
  items: T[];
  loading: boolean;
  error: string | null;
}

/**
 * Hook genérico para operações CRUD no Supabase.
 * Elimina o padrão repetido de fetch+create+update+delete em cada página.
 *
 * @example
 * const { items, loading, fetch, create, update, remove } = useSupabaseCRUD<Comunicado>('comunicados', 'created_at');
 */
export function useSupabaseCRUD<T extends Record<string, any>>(
  table: string,
  orderBy?: string,
) {
  const [state, setState] = useState<CRUDState<T>>({
    items: [],
    loading: false,
    error: null,
  });

  const fetch = useCallback(
    async (filters?: Record<string, any>, limit?: number) => {
      setState(s => ({ ...s, loading: true, error: null }));
      let query = supabase.from(table).select('*');

      if (filters) {
        for (const [key, value] of Object.entries(filters)) {
          query = query.eq(key, value);
        }
      }
      if (orderBy) query = (query as any).order(orderBy, { ascending: false });
      if (limit)   query = (query as any).limit(limit);

      const { data, error } = await query;
      if (error) {
        setState(s => ({ ...s, loading: false, error: error.message }));
        return;
      }
      setState({ items: (data as T[]) ?? [], loading: false, error: null });
    },
    [table, orderBy],
  );

  const create = useCallback(
    async (item: Partial<T>): Promise<T> => {
      const { data, error } = await supabase.from(table).insert([item]).select().single();
      if (error) throw error;
      setState(s => ({ ...s, items: [data as T, ...s.items] }));
      return data as T;
    },
    [table],
  );

  const update = useCallback(
    async (id: string, changes: Partial<T>): Promise<T> => {
      const { data, error } = await supabase
        .from(table)
        .update(changes)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      setState(s => ({ ...s, items: s.items.map(i => (i.id === id ? (data as T) : i)) }));
      return data as T;
    },
    [table],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
      setState(s => ({ ...s, items: s.items.filter(i => i.id !== id) }));
    },
    [table],
  );

  /** Substitui todos os items localmente sem ir ao banco (ex: optimistic update). */
  const setItems = useCallback((items: T[]) => {
    setState(s => ({ ...s, items }));
  }, []);

  return { ...state, fetch, create, update, remove, setItems };
}

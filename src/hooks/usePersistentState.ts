import { useState, useEffect, useCallback } from 'react';

/**
 * Igual ao useState, mas persiste o valor no localStorage.
 * Ao fechar e abrir o site, o estado é restaurado automaticamente.
 *
 * @param key  - Chave única no localStorage (ex: 'agenda_draft_titulo')
 * @param initialValue - Valor inicial (usado se não houver nada salvo)
 */
export function usePersistentState<T>(key: string, initialValue: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored !== null ? (JSON.parse(stored) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (state === initialValue || state === '' || state === null || state === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(state));
      }
    } catch {
      // localStorage indisponível (modo privado, etc.)
    }
  }, [key, state, initialValue]);

  const clearPersisted = useCallback(() => {
    localStorage.removeItem(key);
    setState(initialValue);
  }, [key, initialValue]);

  return [state, setState, clearPersisted] as const;
}

import { useState } from 'react';
import type { ModoLista } from './types';

const VIEW_KEY = 'projetos_view';
const SORT_KEY = 'projetos_sort';

/** Como a lista aparece (cartões ou linhas) e em que ordem. As duas escolhas ficam salvas no navegador. */
export function usePreferenciasLista() {
  const [viewMode, setViewModeState] = useState<ModoLista>(() =>
    localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid',
  );
  const [sortBy, setSortByState] = useState(() => localStorage.getItem(SORT_KEY) ?? 'recent');

  const setViewMode = (mode: ModoLista) => {
    setViewModeState(mode);
    localStorage.setItem(VIEW_KEY, mode);
  };

  const setSortBy = (value: string) => {
    setSortByState(value);
    localStorage.setItem(SORT_KEY, value);
  };

  return { viewMode, setViewMode, sortBy, setSortBy };
}

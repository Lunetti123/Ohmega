import { useState } from 'react';
import type { EventoBase } from './types';
import { applyFilters } from './view';

/** Os filtros de tipo, status e prioridade, e o painel que os mostra. */
export function useFiltrosAgenda() {
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const clear = () => {
    setFilterType('all');
    setFilterStatus('all');
    setFilterPriority('all');
  };

  /** Aplica os filtros de agora a uma lista de eventos. */
  const filtrar = <T extends EventoBase & { priority?: string | null }>(evs: T[]) =>
    applyFilters(evs, { filterType, filterStatus, filterPriority });

  return {
    filterType,
    setFilterType,
    filterStatus,
    setFilterStatus,
    filterPriority,
    setFilterPriority,
    showFilters,
    toggleFilters: () => setShowFilters(p => !p),
    clear,
    filtrar,
  };
}

import { useCallback, useEffect, useState } from 'react';
import { fetchDadosAgenda, type DadosAgenda } from './api';
import type { EventoAgenda, MembroEvento, ProjetoNaAgenda, UsuarioAgenda } from './types';
import { groupMembersByEvent } from './view';

/**
 * Carrega eventos, contas, marcas de cada evento e projetos. `reload` busca tudo de novo depois de
 * cada alteração. Se uma consulta falha, a lista dela fica como estava.
 */
export function useDadosAgenda() {
  const [loading, setLoading] = useState(true);
  const [rawEvents, setRawEvents] = useState<EventoAgenda[]>([]);
  const [allMembers, setAllMembers] = useState<UsuarioAgenda[]>([]);
  const [eventMembers, setEventMembers] = useState<Record<string, MembroEvento[]>>({});
  const [projects, setProjects] = useState<ProjetoNaAgenda[]>([]);

  const apply = useCallback((data: DadosAgenda) => {
    if (data.events) setRawEvents(data.events);
    if (data.users) setAllMembers(data.users);
    if (data.eventMembers) setEventMembers(groupMembersByEvent(data.eventMembers));
    if (data.projects) setProjects(data.projects);
    setLoading(false);
  }, []);

  const reload = useCallback(async () => {
    apply(await fetchDadosAgenda());
  }, [apply]);

  useEffect(() => {
    fetchDadosAgenda().then(apply);
  }, [apply]);

  return { loading, rawEvents, allMembers, eventMembers, projects, reload };
}

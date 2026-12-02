import { useCallback, useEffect, useState } from 'react';
import { fetchDadosProjetos, type DadosProjetos } from './api';
import type {
  ContagemMembrosPorProjeto,
  ContagemTarefasPorProjeto,
  ProjetoItem,
  UsuarioRevisor,
} from './types';
import { countMembersByProject, countTasksByProject } from './view';

/**
 * Carrega projetos, contas aprovadas e as contagens de tarefas e de participantes. `reload` busca tudo
 * de novo depois de cada alteração. Se uma consulta falha, a lista dela fica como estava.
 */
export function useDadosProjetos() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjetoItem[]>([]);
  const [allUsers, setAllUsers] = useState<UsuarioRevisor[]>([]);
  const [taskCounts, setTaskCounts] = useState<ContagemTarefasPorProjeto>({});
  const [memberCounts, setMemberCounts] = useState<ContagemMembrosPorProjeto>({});

  const apply = useCallback((data: DadosProjetos) => {
    if (data.projects) setProjects(data.projects);
    if (data.users) setAllUsers(data.users);
    if (data.tasks) setTaskCounts(countTasksByProject(data.tasks));
    if (data.members) setMemberCounts(countMembersByProject(data.members));
    setLoading(false);
  }, []);

  const reload = useCallback(async () => {
    apply(await fetchDadosProjetos());
  }, [apply]);

  useEffect(() => {
    fetchDadosProjetos().then(apply);
  }, [apply]);

  return { loading, projects, allUsers, taskCounts, memberCounts, reload };
}

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCargosEquipe, fetchDadosProjeto, type DadosProjeto } from './api';
import type {
  ArquivoProjeto,
  AtividadeProjeto,
  CargoEquipe,
  ComentarioProjeto,
  MembroProjeto,
  ProjetoDetalhado,
  TarefaProjeto,
  UsuarioProjeto,
} from './types';

/**
 * Carrega o projeto e tudo que fica nele. `reload` busca de novo depois de cada alteração. Se o
 * projeto não existe (ou não é mais visível), volta para a lista; se outra consulta falha, a lista
 * dela fica como estava. As listas entram na tela assim que chegam e os cargos vêm numa segunda
 * consulta, depois delas; só então o carregamento termina. As tarefas, os comentários e o projeto
 * também podem ser alterados de fora (tempo real e atualizações locais), por isso os setters saem
 * daqui.
 */
export function useDadosProjeto(id: string) {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<ProjetoDetalhado | null>(null);
  const [tasks, setTasks] = useState<TarefaProjeto[]>([]);
  const [members, setMembers] = useState<MembroProjeto[]>([]);
  const [comments, setComments] = useState<ComentarioProjeto[]>([]);
  const [files, setFiles] = useState<ArquivoProjeto[]>([]);
  const [allUsers, setAllUsers] = useState<UsuarioProjeto[]>([]);
  const [teamRoles, setTeamRoles] = useState<CargoEquipe[]>([]);
  const [activities, setActivities] = useState<AtividadeProjeto[]>([]);

  const apply = useCallback(
    async (dados: DadosProjeto) => {
      if (!dados.project) {
        nav('/projetos');
        return;
      }
      setProject(dados.project);
      if (dados.tasks) setTasks(dados.tasks);
      if (dados.members) setMembers(dados.members);
      if (dados.comments) setComments(dados.comments);
      if (dados.files) setFiles(dados.files);
      if (dados.users) setAllUsers(dados.users);
      if (dados.activities) setActivities(dados.activities);
      const cargos = await fetchCargosEquipe();
      if (cargos) setTeamRoles(cargos);
      setLoading(false);
    },
    [nav],
  );

  const reload = useCallback(async () => {
    await apply(await fetchDadosProjeto(id));
  }, [id, apply]);

  useEffect(() => {
    fetchDadosProjeto(id).then(apply);
  }, [id, apply]);

  return {
    loading,
    project,
    setProject,
    tasks,
    setTasks,
    members,
    comments,
    setComments,
    files,
    allUsers,
    teamRoles,
    activities,
    reload,
  };
}

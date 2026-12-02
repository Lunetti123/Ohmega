import { useCallback, useEffect, useState } from 'react';
import { fetchDadosEquipe, type DadosEquipe } from './api';
import type { CargoEquipe, Equipe, Membro, MembroEquipe } from './types';
import { groupByTeam } from './view';

/**
 * Carrega contas, equipes, participantes e cargos de equipe. `reload` busca tudo de novo depois de
 * cada alteração. Se uma consulta falha, a lista dela fica como estava (as equipes ficam vazias).
 */
export function useDadosEquipe() {
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<Membro[]>([]);
  const [teams, setTeams] = useState<Equipe[]>([]);
  const [teamMembers, setTeamMembers] = useState<Record<string, MembroEquipe[]>>({});
  const [teamRoles, setTeamRoles] = useState<CargoEquipe[]>([]);

  const apply = useCallback((data: DadosEquipe) => {
    if (data.members) setMembers(data.members);
    setTeams(data.teams ?? []);
    if (data.teamRoles) setTeamRoles(data.teamRoles);
    if (data.teamMembers) setTeamMembers(groupByTeam(data.teamMembers));
    setLoading(false);
  }, []);

  const reload = useCallback(async () => {
    apply(await fetchDadosEquipe());
  }, [apply]);

  useEffect(() => {
    fetchDadosEquipe().then(apply);
  }, [apply]);

  return { loading, members, teams, teamMembers, teamRoles, reload };
}

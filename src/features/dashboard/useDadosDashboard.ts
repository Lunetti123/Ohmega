import { useCallback, useEffect, useState } from 'react';
import type { ProjetoNaAgenda } from '../agenda/types';
import { fetchDadosDashboard, subscribeToAuditFeed, type DadosDashboard } from './api';
import type {
  ComparacaoSemanal,
  EventoDashboard,
  LogAuditoria,
  LogHoje,
  MarcaEvento,
  TarefaDashboard,
} from './types';
import { buildProjectMap, computeWeeklyComparison, filterMyTasks } from './view';

/**
 * Carrega o painel e mantém o feed de atividade ao vivo. Se uma consulta falha, a parte dela
 * fica como estava. As ações novas do `audit_log` entram no topo do feed, que guarda só as 10 últimas.
 */
export function useDadosDashboard(userId: string) {
  const [loading, setLoading] = useState(true);
  const [rawEvents, setRawEvents] = useState<EventoDashboard[]>([]);
  const [myEventMembers, setMyEventMembers] = useState<MarcaEvento[]>([]);
  const [allEventMembers, setAllEventMembers] = useState<MarcaEvento[]>([]);
  const [auditLogs, setAuditLogs] = useState<LogAuditoria[]>([]);
  const [activeProjectCount, setActiveProjectCount] = useState(0);
  const [projects, setProjects] = useState<ProjetoNaAgenda[]>([]);
  const [myTasks, setMyTasks] = useState<TarefaDashboard[]>([]);
  const [projectsMap, setProjectsMap] = useState<Record<string, string>>({});
  const [allTodayLogs, setAllTodayLogs] = useState<LogHoje[]>([]);
  const [weeklyComparison, setWeeklyComparison] = useState<ComparacaoSemanal | null>(null);

  const apply = useCallback(
    (data: DadosDashboard) => {
      if (data.twoWeeks) setWeeklyComparison(computeWeeklyComparison(data.twoWeeks));

      if (data.events) setRawEvents(data.events);
      if (data.allEventMembers) setAllEventMembers(data.allEventMembers);
      if (data.myEventMembers) setMyEventMembers(data.myEventMembers);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      if (data.activeProjects) setActiveProjectCount(data.activeProjects.length);

      if (data.tasks) setMyTasks(filterMyTasks(data.tasks, userId));

      if (data.projects) {
        setProjectsMap(buildProjectMap(data.projects));
        setProjects(data.projects);
      }

      if (data.todayLogs) setAllTodayLogs(data.todayLogs);

      setLoading(false);
    },
    [userId],
  );

  useEffect(() => {
    fetchDadosDashboard(userId).then(apply);
  }, [userId, apply]);

  // Realtime: atualiza feed de atividade ao vivo
  useEffect(
    () =>
      subscribeToAuditFeed(log => {
        setAuditLogs(prev => [log, ...prev].slice(0, 10));
      }),
    [],
  );

  return {
    loading,
    rawEvents,
    myEventMembers,
    allEventMembers,
    auditLogs,
    activeProjectCount,
    projects,
    myTasks,
    projectsMap,
    allTodayLogs,
    weeklyComparison,
  };
}

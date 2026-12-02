import { supabase } from '../../lib/supabase';
import type { ProjetoNaAgenda } from '../agenda/types';
import type { EventoDashboard, LogAuditoria, LogHoje, MarcaEvento, TarefaDashboard } from './types';

const EVENTO_COLUMNS =
  'id, title, event_date, start_time, end_time, event_type, custom_emoji, custom_color, recurrence_type, recurrence_end_date, status';
const TAREFA_COLUMNS =
  'id, title, status, priority, assigned_to, assigned_users, project_id, due_date, projects(title)';
const PROJETO_COLUMNS = 'id, title, start_date, end_date, status, priority, cover_color';

/** Tudo que o painel mostra. Cada parte vem `null` quando a consulta dela falhou. */
export interface DadosDashboard {
  events: EventoDashboard[] | null;
  /** Quem está marcado em cada evento (de todo mundo, para o progresso). */
  allEventMembers: MarcaEvento[] | null;
  /** Só as marcas de quem está logado. */
  myEventMembers: MarcaEvento[] | null;
  auditLogs: LogAuditoria[] | null;
  /** Os projetos ativos (só o id: o painel conta). */
  activeProjects: { id: string }[] | null;
  tasks: TarefaDashboard[] | null;
  projects: ProjetoNaAgenda[] | null;
  todayLogs: LogHoje[] | null;
  /** As ações da pessoa nas últimas duas semanas (a tela compara as duas). */
  twoWeeks: { created_at: string }[] | null;
}

export async function fetchDadosDashboard(userId: string): Promise<DadosDashboard> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const twoWeeksAgo = new Date(Date.now() - 14 * 86400000).toISOString();

  const [evRes, emRes, emMyRes, auditRes, activeRes, tasksRes, projRes, todayLogsRes] =
    await Promise.all([
      supabase.from('events').select(EVENTO_COLUMNS).order('event_date', { ascending: true }),
      supabase.from('event_members').select('event_id, completed'),
      supabase.from('event_members').select('event_id, completed').eq('user_id', userId),
      supabase
        .from('audit_log')
        .select('id, user_name, action, details, created_at')
        .order('created_at', { ascending: false })
        .limit(10),
      supabase.from('projects').select('id').eq('status', 'ativo'),
      supabase
        .from('project_tasks')
        .select(TAREFA_COLUMNS)
        .neq('status', 'concluida')
        .order('created_at', { ascending: false }),
      supabase.from('projects').select(PROJETO_COLUMNS),
      supabase
        .from('audit_log')
        .select('user_name, action, details')
        .gte('created_at', todayStart.toISOString())
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

  // Comparação semanal: ações desta semana vs semana passada
  const { data: twoWeeksData } = await supabase
    .from('audit_log')
    .select('created_at')
    .eq('user_id', userId)
    .gte('created_at', twoWeeksAgo);

  return {
    events: evRes.data as EventoDashboard[] | null,
    allEventMembers: emRes.data as MarcaEvento[] | null,
    myEventMembers: emMyRes.data as MarcaEvento[] | null,
    auditLogs: auditRes.data as LogAuditoria[] | null,
    activeProjects: activeRes.data as { id: string }[] | null,
    tasks: tasksRes.data as unknown as TarefaDashboard[] | null,
    projects: projRes.data as ProjetoNaAgenda[] | null,
    todayLogs: todayLogsRes.data as LogHoje[] | null,
    twoWeeks: twoWeeksData as { created_at: string }[] | null,
  };
}

/** Acompanha as ações novas do `audit_log` ao vivo. Devolve a função que cancela. */
export function subscribeToAuditFeed(onInsert: (log: LogAuditoria) => void): () => void {
  const channel = supabase
    .channel('dashboard-audit')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_log' }, payload => {
      onInsert(payload.new as LogAuditoria);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

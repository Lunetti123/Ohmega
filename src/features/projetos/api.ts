import { supabase } from '../../lib/supabase';
import type { DbResponse, DbWrite } from '../../lib/db';
import type { CamposProjeto, EventoDoProjeto, ProjetoItem, UsuarioRevisor } from './types';

const PROJETO_COLUMNS =
  'id, title, description, type, status, priority, start_date, end_date, estimated_hours, cover_color, reviewer_id, reviewer_name, created_at';

/** O que a tela de projetos carrega de uma vez. Cada lista vem `null` quando a consulta dela falhou. */
export interface DadosProjetos {
  projects: ProjetoItem[] | null;
  /** Uma linha por tarefa, só com o projeto e o status (a tela conta). */
  tasks: { project_id: string; status: string }[] | null;
  /** Uma linha por participante, só com o projeto (a tela conta). */
  members: { project_id: string }[] | null;
  users: UsuarioRevisor[] | null;
}

/** Os 100 projetos mais novos, as tarefas e os participantes (para contar) e as contas aprovadas. */
export async function fetchDadosProjetos(): Promise<DadosProjetos> {
  const [projRes, tasksRes, membersRes, usersRes] = await Promise.all([
    supabase
      .from('projects')
      .select(PROJETO_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('project_tasks').select('project_id, status'),
    supabase.from('project_members').select('project_id'),
    supabase.from('users').select('id,name,role').neq('role', 'public'),
  ]);

  return {
    projects: projRes.data as ProjetoItem[] | null,
    tasks: tasksRes.data as DadosProjetos['tasks'],
    members: membersRes.data as DadosProjetos['members'],
    users: usersRes.data as UsuarioRevisor[] | null,
  };
}

/** Cria o projeto e devolve só o id (a tela usa para a auditoria). */
export async function createProject(
  fields: CamposProjeto & { created_by: string; created_by_name: string },
): Promise<DbResponse<{ id: string }>> {
  const { data, error } = await supabase.from('projects').insert(fields).select('id').single();
  return { data: data as { id: string } | null, error };
}

export async function updateProject(id: string, fields: CamposProjeto): Promise<DbWrite> {
  const { error } = await supabase.from('projects').update(fields).eq('id', id);
  return { error };
}

export async function deleteProject(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  return { error };
}

/** Coloca na agenda os eventos que nascem junto com o projeto (prazo e início). */
export async function createProjectEvents(events: EventoDoProjeto[]): Promise<DbWrite> {
  const { error } = await supabase.from('events').insert(events);
  return { error };
}

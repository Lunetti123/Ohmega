import { supabase } from '../../lib/supabase';
import type { DbError, DbResponse, DbWrite } from '../../lib/db';
import type {
  ArquivoProjeto,
  AtividadeProjeto,
  AtualizacaoProjeto,
  CamposTarefa,
  CargoEquipe,
  ComentarioProjeto,
  ItemChecklist,
  MembroProjeto,
  MudancaTarefa,
  NovoArquivo,
  ProjetoDetalhado,
  TarefaProjeto,
  UsuarioParaAviso,
  UsuarioProjeto,
} from './types';

const PROJETO_COLUMNS =
  'id, title, description, status, priority, start_date, end_date, estimated_hours, reviewer_id, reviewer_name, cover_color, created_by, created_by_name';
const TAREFA_COLUMNS =
  'id, project_id, title, description, status, priority, assigned_to, assigned_to_name, assigned_users, assigned_cargo, estimated_hours, due_date, task_type, checklist';
const MEMBRO_COLUMNS = 'id, project_id, user_id, role';
const COMENTARIO_COLUMNS = 'id, project_id, user_id, user_name, content, created_at';
const ARQUIVO_COLUMNS =
  'id, project_id, name, file_url, file_type, uploaded_by, uploaded_by_name, created_at';
const ATIVIDADE_COLUMNS = 'id, user_id, hours_spent, participant_users';
const CARGO_COLUMNS = 'id, name, description';

/** O que a tela carrega de uma vez. Cada parte vem `null` quando a consulta dela falhou. */
export interface DadosProjeto {
  project: ProjetoDetalhado | null;
  tasks: TarefaProjeto[] | null;
  members: MembroProjeto[] | null;
  comments: ComentarioProjeto[] | null;
  files: ArquivoProjeto[] | null;
  users: UsuarioProjeto[] | null;
  activities: AtividadeProjeto[] | null;
}

/** O projeto com tarefas, membros, comentários, arquivos, contas aprovadas e atividades. */
export async function fetchDadosProjeto(id: string): Promise<DadosProjeto> {
  const [projRes, tasksRes, membersRes, commentsRes, filesRes, usersRes, actsRes] =
    await Promise.all([
      supabase.from('projects').select(PROJETO_COLUMNS).eq('id', id).single(),
      supabase
        .from('project_tasks')
        .select(TAREFA_COLUMNS)
        .eq('project_id', id)
        .order('created_at', { ascending: true }),
      supabase.from('project_members').select(MEMBRO_COLUMNS).eq('project_id', id),
      supabase
        .from('project_comments')
        .select(COMENTARIO_COLUMNS)
        .eq('project_id', id)
        .order('created_at', { ascending: true }),
      supabase
        .from('project_files')
        .select(ARQUIVO_COLUMNS)
        .eq('project_id', id)
        .order('created_at', { ascending: false }),
      supabase.from('users').select('id,name,email,avatar_url').neq('role', 'public'),
      supabase.from('project_activities').select(ATIVIDADE_COLUMNS).eq('project_id', id),
    ]);

  return {
    project: projRes.data as ProjetoDetalhado | null,
    tasks: tasksRes.data as TarefaProjeto[] | null,
    members: membersRes.data as MembroProjeto[] | null,
    comments: commentsRes.data as ComentarioProjeto[] | null,
    files: filesRes.data as ArquivoProjeto[] | null,
    users: usersRes.data as UsuarioProjeto[] | null,
    activities: actsRes.data as AtividadeProjeto[] | null,
  };
}

/** Os cargos da equipe, por nome. A tela só pede depois que o projeto existe e as listas já chegaram. */
export async function fetchCargosEquipe(): Promise<CargoEquipe[] | null> {
  const { data } = await supabase.from('team_roles').select(CARGO_COLUMNS).order('name');
  return data as CargoEquipe[] | null;
}

// ── Tarefas ──────────────────────────────────────────────────

export async function createTask(
  fields: CamposTarefa & { project_id: string; status: string },
): Promise<DbWrite> {
  const { error } = await supabase.from('project_tasks').insert(fields);
  return { error };
}

export async function updateTask(id: string, fields: CamposTarefa): Promise<DbWrite> {
  const { error } = await supabase.from('project_tasks').update(fields).eq('id', id);
  return { error };
}

export async function updateTaskStatus(id: string, status: string): Promise<DbWrite> {
  const { error } = await supabase.from('project_tasks').update({ status }).eq('id', id);
  return { error };
}

export async function updateTaskChecklist(
  id: string,
  checklist: ItemChecklist[],
): Promise<DbWrite> {
  const { error } = await supabase.from('project_tasks').update({ checklist }).eq('id', id);
  return { error };
}

export async function deleteTask(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('project_tasks').delete().eq('id', id);
  return { error };
}

/** E-mail, nome e preferência de aviso de quem recebeu a tarefa. */
export async function fetchUsuarioParaAviso(userId: string): Promise<DbResponse<UsuarioParaAviso>> {
  const { data, error } = await supabase
    .from('users')
    .select('email, name, notif_email')
    .eq('id', userId)
    .single();
  return { data: data as UsuarioParaAviso | null, error };
}

// ── Membros ──────────────────────────────────────────────────

export async function createMember(fields: {
  project_id: string;
  user_id: string;
  role: string;
}): Promise<DbWrite> {
  const { error } = await supabase.from('project_members').insert(fields);
  return { error };
}

export async function deleteMember(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('project_members').delete().eq('id', id);
  return { error };
}

// ── Comentários ──────────────────────────────────────────────

export async function createComment(fields: {
  project_id: string;
  user_id: string;
  user_name: string;
  content: string;
}): Promise<DbWrite> {
  const { error } = await supabase.from('project_comments').insert(fields);
  return { error };
}

// ── Arquivos ─────────────────────────────────────────────────

/** Envia o arquivo para o bucket `project-files` e devolve o endereço público dele. */
export async function uploadProjectFile(
  path: string,
  file: File,
): Promise<{ url: string; error: null } | { url: null; error: DbError }> {
  const { error } = await supabase.storage
    .from('project-files')
    .upload(path, file, { upsert: true });
  if (error) return { url: null, error };
  const { data } = supabase.storage.from('project-files').getPublicUrl(path);
  return { url: data.publicUrl, error: null };
}

export async function createFileRecord(fields: NovoArquivo): Promise<DbWrite> {
  const { error } = await supabase.from('project_files').insert(fields);
  return { error };
}

export async function deleteFileRecord(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('project_files').delete().eq('id', id);
  return { error };
}

// ── Projeto ──────────────────────────────────────────────────

export async function updateProject(id: string, fields: AtualizacaoProjeto): Promise<DbWrite> {
  const { error } = await supabase.from('projects').update(fields).eq('id', id);
  return { error };
}

export async function updateProjectStatus(id: string, status: string): Promise<DbWrite> {
  const { error } = await supabase.from('projects').update({ status }).eq('id', id);
  return { error };
}

// ── Tempo real ───────────────────────────────────────────────

/** Acompanha os comentários novos do projeto ao vivo. Devolve a função que cancela. */
export function subscribeToComments(
  projectId: string,
  onInsert: (comment: ComentarioProjeto) => void,
): () => void {
  const channel = supabase
    .channel(`project-comments-${projectId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'project_comments',
        filter: `project_id=eq.${projectId}`,
      },
      payload => onInsert(payload.new as ComentarioProjeto),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/** Acompanha criar, editar e apagar tarefa do projeto ao vivo. Devolve a função que cancela. */
export function subscribeToTasks(
  projectId: string,
  onChange: (change: MudancaTarefa) => void,
): () => void {
  const channel = supabase
    .channel(`project-tasks-${projectId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'project_tasks',
        filter: `project_id=eq.${projectId}`,
      },
      payload =>
        onChange({
          eventType: payload.eventType as MudancaTarefa['eventType'],
          new: payload.new as TarefaProjeto,
          old: payload.old as Partial<TarefaProjeto>,
        }),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

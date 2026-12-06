/**
 * Tipos da tela de detalhe do projeto. O cliente do Supabase ainda não tem os tipos do banco gerados,
 * então aqui ficam só as colunas que a tela lê, conferidas contra o schema de produção.
 */

/** Os cinco blocos da tela. */
export type AbaProjeto = 'kanban' | 'membros' | 'diario' | 'arquivos' | 'comentarios';

/** Linha de `projects` com as colunas que a tela usa. Status e prioridade são texto livre no banco. */
export interface ProjetoDetalhado {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string | null;
  start_date: string | null;
  end_date: string | null;
  estimated_hours: number | null;
  reviewer_id: string | null;
  reviewer_name: string | null;
  cover_color: string | null;
  created_by: string | null;
  created_by_name: string | null;
}

/** O formulário de edição começa como cópia do projeto; o campo de horas vira texto ao digitar. */
export type FormularioProjeto = Omit<ProjetoDetalhado, 'estimated_hours'> & {
  estimated_hours: number | string | null;
};

/** O que a tela grava em `projects` ao salvar a edição. */
export interface AtualizacaoProjeto {
  title: string;
  description: string | null;
  status: string;
  priority: string | null;
  start_date: string | null;
  end_date: string | null;
  estimated_hours: number | string | null;
  reviewer_id: string | null;
  reviewer_name: string | null;
  cover_color: string | null;
}

export interface ItemChecklist {
  id: string;
  text: string;
  done: boolean;
}

/** Pessoa atribuída a uma tarefa (a coluna `assigned_users` guarda uma lista disto em JSON). */
export interface PessoaAtribuida {
  id: string;
  name: string;
}

/** Linha de `project_tasks`. As colunas em JSON podem vir nulas ou em outro formato, e a tela confere. */
export interface TarefaProjeto {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  assigned_users: PessoaAtribuida[] | null;
  assigned_cargo: string | null;
  estimated_hours: number | null;
  due_date: string | null;
  task_type: string | null;
  checklist: ItemChecklist[] | null;
}

/** O formulário de tarefa: tudo texto, como vem dos campos (as horas podem vir do banco como número). */
export interface FormularioTarefa {
  title: string;
  description: string;
  priority: string;
  assigned_to: string;
  assigned_to_name: string;
  assigned_users: PessoaAtribuida[];
  estimated_hours: string | number;
  due_date: string;
  task_type: string;
  assigned_cargo: string;
  checklist: ItemChecklist[];
}

/** O que a tela grava em `project_tasks` ao criar ou editar. */
export interface CamposTarefa {
  title: string;
  description: string | null;
  priority: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  assigned_users: PessoaAtribuida[];
  assigned_cargo: string | null;
  estimated_hours: number | null;
  due_date: string | null;
  task_type: string;
  checklist: ItemChecklist[];
}

/** Linha de `project_members`. */
export interface MembroProjeto {
  id: string;
  project_id: string;
  user_id: string;
  role: string;
}

export interface FormularioMembro {
  user_id: string;
  role: string;
}

/** Linha de `project_comments`. */
export interface ComentarioProjeto {
  id: string;
  project_id: string;
  user_id: string;
  user_name: string | null;
  content: string;
  created_at: string;
}

/** Linha de `project_files`. */
export interface ArquivoProjeto {
  id: string;
  project_id: string;
  name: string;
  file_url: string;
  file_type: string | null;
  uploaded_by: string | null;
  uploaded_by_name: string | null;
  created_at: string;
}

/** O que a tela grava em `project_files` depois de enviar o arquivo. */
export interface NovoArquivo {
  project_id: string;
  name: string;
  file_url: string;
  file_type: string | undefined;
  uploaded_by: string;
  uploaded_by_name: string;
}

/**
 * Conta que pode ser membro ou revisor. No banco `name` pode ser nulo, mas a tela sempre tratou
 * como texto (e o diário de atividades, que recebe esta lista, também).
 */
export interface UsuarioProjeto {
  id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
}

/** Linha de `team_roles`: os cargos que uma tarefa pode ter como responsável. */
export interface CargoEquipe {
  id: string;
  name: string;
  description: string | null;
}

/** Só o que a tela lê de `project_activities`: as horas registradas e quem participou. */
export interface AtividadeProjeto {
  id: string;
  user_id: string | null;
  hours_spent: number | null;
  participant_users: PessoaAtribuida[] | null;
}

/** Quem recebe o aviso por e-mail de uma tarefa nova. */
export interface UsuarioParaAviso {
  email: string | null;
  name: string | null;
  notif_email: boolean | null;
}

/** Uma mudança em `project_tasks` vinda do tempo real. Em `DELETE` só `old` (com o id) é confiável. */
export interface MudancaTarefa {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: TarefaProjeto;
  old: Partial<TarefaProjeto>;
}

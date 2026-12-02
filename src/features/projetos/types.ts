/** Linha de `projects` com as colunas que a lista usa. Tipo, status e prioridade são texto livre no banco. */
export interface ProjetoItem {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  priority: string | null;
  start_date: string | null;
  end_date: string | null;
  estimated_hours: number | null;
  cover_color: string | null;
  reviewer_id: string | null;
  reviewer_name: string | null;
  created_at: string;
}

/** Quem pode ser revisor ou orientador: contas já aprovadas. */
export interface UsuarioRevisor {
  id: string;
  name: string | null;
  role: string | null;
}

/** Tarefas de um projeto: quantas existem e quantas já foram concluídas. */
export interface ContagemTarefas {
  total: number;
  done: number;
}

export type ContagemTarefasPorProjeto = Record<string, ContagemTarefas>;
export type ContagemMembrosPorProjeto = Record<string, number>;

/** O que a tela grava em `projects` ao criar, editar ou clonar. */
export interface CamposProjeto {
  title: string;
  description: string | null;
  type: string;
  status: string;
  priority: string | null;
  start_date: string | null;
  end_date: string | null;
  estimated_hours: number | null;
  cover_color: string | null;
  reviewer_id: string | null;
  reviewer_name: string | null;
}

/** Evento que um projeto novo cria na agenda (prazo e início). */
export interface EventoDoProjeto {
  title: string;
  description: string;
  event_date: string;
  event_type: 'entrega_projeto' | 'atividade';
  priority: string;
  status: 'pendente';
  created_by: string;
  created_by_name: string;
  recurrence_type: 'none';
}

export type ModoLista = 'grid' | 'list';

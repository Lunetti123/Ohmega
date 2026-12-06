import type { EventoBase, MembroEvento } from '../agenda/types';

export type EventoDashboard = EventoBase;

/** Só o que o painel precisa de quem foi marcado num evento: o evento e se concluiu. */
export type MarcaEvento = Pick<MembroEvento, 'event_id' | 'completed'>;

/** Tarefa ainda não concluída, com o título do projeto dela. */
export interface TarefaDashboard {
  id: string;
  title: string;
  status: string;
  priority: string | null;
  assigned_to: string | null;
  /** Lista de `{ id, name }` das pessoas atribuídas (coluna jsonb). */
  assigned_users: { id?: string }[] | null;
  project_id: string;
  due_date: string | null;
  projects: { title: string } | null;
}

/** Linha do feed de atividade recente. */
export interface LogAuditoria {
  id: string;
  user_name: string | null;
  action: string | null;
  details: string | null;
  created_at: string;
}

/** Linha da lista "atividade de hoje". */
export interface LogHoje {
  user_name: string | null;
  action: string | null;
  details: string | null;
}

/** Quantas ações a pessoa fez nesta semana e na anterior. */
export interface ComparacaoSemanal {
  thisWeek: number;
  lastWeek: number;
}

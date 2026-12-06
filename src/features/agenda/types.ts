/** O mínimo que Agenda e Dashboard leem de um evento da tabela `events`. */
export interface EventoBase {
  id: string;
  title: string;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  event_type: string;
  custom_emoji: string | null;
  custom_color: string | null;
  recurrence_type: string | null;
  recurrence_end_date: string | null;
  status: string | null;
}

/** O evento inteiro, como a Agenda carrega. */
export interface EventoAgenda extends EventoBase {
  description: string | null;
  location: string | null;
  priority: string | null;
  created_by: string | null;
  created_by_name: string | null;
  notify_1week: boolean | null;
  notify_1day: boolean | null;
}

/**
 * Um evento como a tela o mostra: o de verdade, uma repetição dele (`_isRecurrence`, com o id do
 * original em `_baseId`) ou o prazo ou o início de um projeto (`_isProject`).
 */
export type EventoNaTela<T extends EventoBase = EventoAgenda> = T & {
  _isRecurrence?: boolean;
  _baseId?: string;
  _isProject?: boolean;
  _projectId?: string;
};

/** O projeto com as datas e a cor que viram eventos na agenda. */
export interface ProjetoNaAgenda {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  status: string | null;
  priority: string | null;
  cover_color: string | null;
}

/** Quem foi marcado num evento (`event_members`) e se já concluiu a parte dele. */
export interface MembroEvento {
  id: string;
  event_id: string;
  user_id: string;
  completed: boolean | null;
}

/** Conta que pode ser escolhida como responsável por um evento. */
export interface UsuarioAgenda {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  avatar_url: string | null;
}

/** Formulário de criar e editar evento. */
export interface EventoForm {
  title: string;
  description: string;
  event_date: string;
  start_time: string;
  end_time: string;
  event_type: string;
  custom_emoji: string;
  custom_color: string;
  recurrence_type: string;
  recurrence_end_date: string;
  location: string;
  priority: string;
  status: string;
  selectedMembers: string[];
  notify_1w: boolean;
  notify_1d: boolean;
}

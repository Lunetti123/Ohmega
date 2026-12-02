/** Linha da tabela `comunicados`. */
export interface Comunicado {
  id: string;
  title: string;
  body: string | null;
  type: string;
  is_pinned: boolean;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

/** Quem recebe o e-mail de um comunicado novo. */
export interface DestinatarioEmail {
  id: string;
  name: string | null;
  email: string | null;
}

/** Filtros da lista: tipo, busca e "só não lidos". */
export interface FiltrosComunicados {
  filterType: string;
  search: string;
  showOnlyUnread: boolean;
}

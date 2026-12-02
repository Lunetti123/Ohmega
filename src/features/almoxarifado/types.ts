/** Linha da tabela `inventory_items`, com as colunas que a tela usa. O estado é texto livre no banco. */
export interface ItemEstoque {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  location: string | null;
  state: string;
  photo_url: string | null;
  borrowed_by: string | null;
  created_at: string;
  updated_at: string | null;
}

/** Formulário de criar e editar item. `uploading` só diz que a foto ainda está subindo. */
export interface ItemForm {
  name: string;
  description: string;
  quantity: number;
  location: string;
  state: string;
  photo_url: string;
  uploading: boolean;
}

export type AcaoEmprestimo = 'emprestar' | 'devolver';

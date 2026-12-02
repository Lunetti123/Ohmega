import { supabase } from '../../lib/supabase';
import type { DbError, DbResponse, DbWrite } from '../../lib/db';
import type { ItemEstoque } from './types';

const COLUMNS =
  'id, name, description, quantity, location, state, photo_url, borrowed_by, created_at, updated_at';

/** Os itens do mais novo para o mais antigo. */
export async function listItems(): Promise<DbResponse<ItemEstoque[]>> {
  const { data, error } = await supabase
    .from('inventory_items')
    .select(COLUMNS)
    .order('created_at', { ascending: false });
  return { data: data as ItemEstoque[] | null, error };
}

/** O que a tela grava ao criar ou editar um item. */
export interface CamposItem {
  name: string;
  description: string | null;
  quantity: number;
  location: string | null;
  state: string;
  photo_url: string | null;
}

export async function createItem(
  fields: CamposItem & { created_by: string },
): Promise<DbResponse<ItemEstoque>> {
  const { data, error } = await supabase
    .from('inventory_items')
    .insert(fields)
    .select(COLUMNS)
    .single();
  return { data: data as ItemEstoque | null, error };
}

export async function updateItem(
  id: string,
  fields: CamposItem & { updated_at: string },
): Promise<DbWrite> {
  const { error } = await supabase.from('inventory_items').update(fields).eq('id', id);
  return { error };
}

export async function deleteItem(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('inventory_items').delete().eq('id', id);
  return { error };
}

/** Muda o estado do item e quem está com ele (empréstimo ou devolução). */
export async function setItemLoanState(
  id: string,
  fields: { state: string; borrowed_by: string | null; borrowed_at: string | null },
): Promise<DbWrite> {
  const { error } = await supabase.from('inventory_items').update(fields).eq('id', id);
  return { error };
}

/** Registra no histórico (`inventory_loans`) quem pegou ou devolveu o item. */
export async function logLoan(entry: {
  item_id: string;
  user_id: string;
  user_name: string;
  action: 'emprestimo' | 'devolucao';
}): Promise<DbWrite> {
  const { error } = await supabase.from('inventory_loans').insert(entry);
  return { error };
}

/** Envia a foto do item para o bucket `project-files` e devolve o endereço público. */
export async function uploadItemPhoto(
  file: File,
): Promise<{ publicUrl: string | null; error: DbError | null }> {
  const ext = file.name.split('.').pop();
  const path = `inventory/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('project-files').upload(path, file);
  if (error) return { publicUrl: null, error };
  const { data } = supabase.storage.from('project-files').getPublicUrl(path);
  return { publicUrl: data.publicUrl, error: null };
}

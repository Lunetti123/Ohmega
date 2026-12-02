import { supabase } from '../../lib/supabase';
import type { DbResponse, DbWrite } from '../../lib/db';
import type { Comunicado, DestinatarioEmail } from './types';

const COLUMNS = 'id, title, body, type, is_pinned, created_by, created_by_name, created_at';

/** Tamanho de cada página da lista. */
export const PAGE_SIZE = 50;

/** Os fixados primeiro e, dentro de cada grupo, os mais novos. */
export async function listComunicados(): Promise<DbResponse<Comunicado[]>> {
  const { data, error } = await supabase
    .from('comunicados')
    .select(COLUMNS)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE);
  return { data: data as Comunicado[] | null, error };
}

/** A página seguinte, a partir de quantos comunicados a tela já tem. */
export async function listMoreComunicados(offset: number): Promise<DbResponse<Comunicado[]>> {
  const { data, error } = await supabase
    .from('comunicados')
    .select(COLUMNS)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);
  return { data: data as Comunicado[] | null, error };
}

export async function createComunicado(input: {
  title: string;
  body: string | null;
  type: string;
  is_pinned: boolean;
  created_by: string;
  created_by_name: string;
}): Promise<DbWrite> {
  const { error } = await supabase.from('comunicados').insert(input);
  return { error };
}

export async function deleteComunicado(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('comunicados').delete().eq('id', id);
  return { error };
}

export async function setComunicadoPinned(id: string, isPinned: boolean): Promise<DbWrite> {
  const { error } = await supabase.from('comunicados').update({ is_pinned: isPinned }).eq('id', id);
  return { error };
}

/** Quem pediu aviso por e-mail, menos a pessoa que publicou. */
export async function listEmailRecipients(
  exceptUserId: string,
): Promise<DbResponse<DestinatarioEmail[]>> {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, email')
    .eq('notif_email', true)
    .neq('id', exceptUserId);
  return { data: data as DestinatarioEmail[] | null, error };
}

export interface ComunicadosRealtimeHandlers {
  onInsert: (item: Comunicado) => void;
  onDelete: (id: string) => void;
  onUpdate: () => void;
}

/** Acompanha a tabela ao vivo (novos, apagados e editados). Devolve a função que cancela. */
export function subscribeToComunicados(handlers: ComunicadosRealtimeHandlers): () => void {
  const channel = supabase
    .channel('comunicados-page')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'comunicados' },
      payload => {
        handlers.onInsert(payload.new as Comunicado);
      },
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'comunicados' },
      payload => {
        handlers.onDelete((payload.old as { id: string }).id);
      },
    )
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'comunicados' }, () => {
      handlers.onUpdate();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

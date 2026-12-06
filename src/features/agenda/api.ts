import { supabase } from '../../lib/supabase';
import type { DbResponse, DbWrite } from '../../lib/db';
import type { EventoAgenda, MembroEvento, ProjetoNaAgenda, UsuarioAgenda } from './types';

const EVENTO_COLUMNS =
  'id, title, description, event_date, start_time, end_time, event_type, custom_emoji, custom_color, recurrence_type, recurrence_end_date, location, priority, status, created_by, created_by_name, notify_1week, notify_1day';
const USUARIO_COLUMNS = 'id,name,email,role,avatar_url';
const MEMBRO_EVENTO_COLUMNS = 'id, event_id, user_id, completed';
const PROJETO_COLUMNS = 'id,title,status,type,start_date,end_date,cover_color,priority';

/** O que a Agenda carrega de uma vez. Cada lista vem `null` quando a consulta dela falhou. */
export interface DadosAgenda {
  events: EventoAgenda[] | null;
  users: UsuarioAgenda[] | null;
  eventMembers: MembroEvento[] | null;
  projects: ProjetoNaAgenda[] | null;
}

/** Os 300 primeiros eventos por data, as contas, quem está marcado em cada evento e os projetos com prazo. */
export async function fetchDadosAgenda(): Promise<DadosAgenda> {
  const [evRes, memRes, emRes, projRes] = await Promise.all([
    supabase
      .from('events')
      .select(EVENTO_COLUMNS)
      .order('event_date', { ascending: true })
      .limit(300),
    supabase.from('users').select(USUARIO_COLUMNS),
    supabase.from('event_members').select(MEMBRO_EVENTO_COLUMNS),
    supabase.from('projects').select(PROJETO_COLUMNS).not('end_date', 'is', null),
  ]);

  return {
    events: evRes.data as EventoAgenda[] | null,
    users: memRes.data as UsuarioAgenda[] | null,
    eventMembers: emRes.data as MembroEvento[] | null,
    projects: projRes.data as ProjetoNaAgenda[] | null,
  };
}

/** O que a tela grava em `events` ao criar ou editar. */
export interface CamposEvento {
  title: string;
  description: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  event_type: string;
  custom_emoji: string | null;
  custom_color: string | null;
  recurrence_type: string;
  recurrence_end_date: string | null;
  location: string | null;
  priority: string;
  status: string;
  notify_1week: boolean;
  notify_1day: boolean;
}

/** Cria o evento e devolve só o id (a tela usa para marcar as pessoas e para a auditoria). */
export async function createEvent(
  fields: CamposEvento & { created_by: string; created_by_name: string },
): Promise<DbResponse<{ id: string }>> {
  const { data, error } = await supabase.from('events').insert(fields).select('id').single();
  return { data: data as { id: string } | null, error };
}

export async function updateEvent(id: string, fields: CamposEvento): Promise<DbWrite> {
  const { error } = await supabase.from('events').update(fields).eq('id', id);
  return { error };
}

export async function updateEventStatus(id: string, status: string): Promise<DbWrite> {
  const { error } = await supabase.from('events').update({ status }).eq('id', id);
  return { error };
}

export async function deleteEvent(id: string): Promise<DbWrite> {
  const { error } = await supabase.from('events').delete().eq('id', id);
  return { error };
}

/** Marca as pessoas como responsáveis pelo evento. */
export async function addEventMembers(eventId: string, userIds: string[]): Promise<DbWrite> {
  const { error } = await supabase
    .from('event_members')
    .insert(userIds.map(uid => ({ event_id: eventId, user_id: uid })));
  return { error };
}

/** Tira todas as marcas do evento (a edição apaga e marca de novo). */
export async function deleteEventMembers(eventId: string): Promise<DbWrite> {
  const { error } = await supabase.from('event_members').delete().eq('event_id', eventId);
  return { error };
}

/** Liga ou desliga a conclusão da parte de uma pessoa no evento. */
export async function updateEventMember(
  id: string,
  fields: { completed: boolean; completed_at: string | null; completed_by_name: string },
): Promise<DbWrite> {
  const { error } = await supabase.from('event_members').update(fields).eq('id', id);
  return { error };
}

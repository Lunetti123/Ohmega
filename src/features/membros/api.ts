import { supabase } from '../../lib/supabase';

export type ChangeRoleResult =
  | { ok: true }
  | { ok: false; kind: 'denied' | 'error'; message: string };

/**
 * Troca o cargo de um usuário em `public.users`.
 *
 * Quem decide de verdade é o banco. O gatilho `guard_users_role` recusa com erro (código 42501 ou 22023,
 * mensagem em português) e a política da tabela filtra a linha, caso em que o PostgREST responde sem erro
 * e com 0 linhas. Os dois precisam virar aviso na tela: antes, o app mostrava "cargo atualizado" mesmo
 * quando o banco recusava, e ainda gravava a auditoria de uma troca que não aconteceu.
 */
export async function changeUserRole(userId: string, newRole: string): Promise<ChangeRoleResult> {
  const { data, error } = await supabase
    .from('users')
    .update({ role: newRole })
    .eq('id', userId)
    .select('id');

  if (error) {
    const denied = error.code === '42501' || error.code === '22023';
    return {
      ok: false,
      kind: denied ? 'denied' : 'error',
      message: denied ? error.message : 'Erro ao alterar cargo.',
    };
  }

  if (!data || data.length === 0) {
    return { ok: false, kind: 'denied', message: 'Você não tem permissão para alterar este cargo.' };
  }

  return { ok: true };
}

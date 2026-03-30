import { supabase } from './supabase';

export async function logAudit(
  action: string,
  details: string,
  entityType?: string,
  entityId?: string
) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data: profile } = await supabase
      .from('users')
      .select('name')
      .eq('id', session.user.id)
      .single();

    await supabase.from('audit_log').insert({
      user_id: session.user.id,
      user_name: profile?.name || session.user.email?.split('@')[0] || 'Desconhecido',
      action,
      details,
      entity_type: entityType || null,
      entity_id: entityId || null,
    });
  } catch (err) {
    if (import.meta.env.DEV) console.error('Erro ao registrar auditoria:', err);
  }
}

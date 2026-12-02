import { supabase } from '../../lib/supabase';
import type { DbError, DbWrite } from '../../lib/db';

/** Campos do perfil que a tela grava. A data de entrada só vai quando foi preenchida. */
export interface CamposPerfil {
  name: string;
  avatar_url: string;
  joined_project_at?: string;
}

export async function updatePerfil(userId: string, fields: CamposPerfil): Promise<DbWrite> {
  const { error } = await supabase.from('users').update(fields).eq('id', userId);
  return { error };
}

/** Marca na conta se o aviso por push está ligado (`users.notif_push`). */
export async function setPushFlag(userId: string, active: boolean): Promise<DbWrite> {
  const { error } = await supabase.from('users').update({ notif_push: active }).eq('id', userId);
  return { error };
}

/** Envia a foto de perfil para o bucket `avatars` e devolve o endereço público. */
export async function uploadAvatar(
  file: File,
  userId: string,
): Promise<{ publicUrl: string | null; error: DbError | null }> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}-${Date.now()}.${fileExt}`;

  const { error } = await supabase.storage.from('avatars').upload(fileName, file, { upsert: true });
  if (error) return { publicUrl: null, error };

  const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
  return { publicUrl: data.publicUrl, error: null };
}

/** Troca a senha de quem está logado. */
export async function updatePassword(newPassword: string): Promise<DbWrite> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return { error };
}

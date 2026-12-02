import { supabase } from '../../lib/supabase';
import type { SessionUserLike } from '../../lib/auth';
import { useProfileStore } from '../../stores/useProfileStore';
import type { Profile } from '../../types';

/**
 * Copia o e-mail do login (Auth) para `users.email` quando os dois divergem, por exemplo depois
 * de a pessoa trocar o e-mail. Escreve só `email`: o cargo e o resto do perfil não são tocados.
 * Falha de rede aqui não atrapalha ninguém, então o erro é engolido.
 */
export async function syncAuthEmail(
  user: SessionUserLike,
  profile: Pick<Profile, 'email'>,
): Promise<void> {
  const email = user.email;
  if (!email || profile.email === email) return;

  try {
    const { error } = await supabase.from('users').update({ email }).eq('id', user.id);
    if (!error) useProfileStore.getState().updateProfile({ email });
  } catch {
    // Sincronização em segundo plano: tenta de novo no próximo login.
  }
}

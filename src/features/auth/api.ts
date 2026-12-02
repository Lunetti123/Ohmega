import { supabase } from '../../lib/supabase';
import type { SessionUserLike } from '../../lib/auth';
import { useProfileStore } from '../../stores/useProfileStore';
import type { Profile } from '../../types';

/** Entra com e-mail e senha. Devolve o par `{ data, error }` do Auth do Supabase. */
export function signInWithPassword(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

/** Cria a conta. O nome vai nos metadados do Auth (`full_name`). */
export function signUpWithPassword(email: string, password: string, fullName: string) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
}

/** Manda o link de recuperação de senha; `redirectTo` é para onde o link leva. */
export function sendPasswordReset(email: string, redirectTo: string) {
  return supabase.auth.resetPasswordForEmail(email, { redirectTo });
}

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

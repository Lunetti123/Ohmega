import { supabase, isSupabaseConfigured } from './supabase';
import { useProfileStore } from '../stores/useProfileStore';
import { canAccess, type AccessOptions } from './permissions';
import type { Profile } from '../types';

export type AuthRedirectReason =
  | 'session_expired'
  | 'profile_missing'
  | 'network_error'
  | 'config_error';

export interface SessionUserLike {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}

export type ProfileResolution =
  | { status: 'ok'; profile: Profile }
  | { status: 'profile_missing' }
  | { status: 'network_error'; error: string }
  | { status: 'query_error'; error: string };

export type AuthSessionResult =
  | { status: 'ok'; profile: Profile; userId: string }
  | { status: 'unauthenticated'; reason?: AuthRedirectReason }
  | { status: 'forbidden'; profile: Profile }
  | { status: 'profile_missing' }
  | { status: 'network_error'; error: string };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function extractErrorMessage(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string') return msg;
  }
  return '';
}

export function isNetworkOrServerOfflineError(errorMsg: string): boolean {
  const msg = errorMsg.toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('err_name_not_resolved') ||
    msg.includes('enotfound') ||
    msg.includes('fetch failed') ||
    msg.includes('timeout') ||
    msg.includes('aborted')
  );
}

export function translateAuthError(errorMsg: string): string {
  const msg = errorMsg.toLowerCase();

  if (isNetworkOrServerOfflineError(msg)) {
    return 'Não foi possível conectar ao servidor do Ohmega. Verifique sua internet ou se o projeto no Supabase está pausado por inatividade.';
  }
  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos. Confira os dados ou use "Esqueci minha senha".';
  }
  if (msg.includes('user already registered')) {
    return 'Este e-mail já tem cadastro. Use "Entrar" ou recupere a senha.';
  }
  if (msg.includes('password should be')) {
    // O número é o mesmo que o Profile.tsx exige ao trocar a senha (6). Só vira 8 se os dois mudarem.
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Muitas tentativas. Aguarde um minuto e tente de novo.';
  }
  if (
    msg.includes('validation failed') ||
    msg.includes('invalid email') ||
    msg.includes('unable to validate email')
  ) {
    return 'O e-mail informado não é válido. Confira e tente de novo.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Você precisa confirmar o e-mail antes de entrar. Procure a mensagem na caixa de entrada ou no spam.';
  }
  if (msg.includes('signup is disabled')) {
    return 'Novos cadastros estão temporariamente desabilitados pelo administrador.';
  }
  return 'Não foi possível concluir agora. Tente de novo; se continuar, avise a equipe de software.';
}

export function getAuthRedirectMessage(reason: string | null): string | null {
  switch (reason) {
    case 'profile_missing':
      return 'Sua conta foi autenticada, mas o perfil ainda não existe na equipe (tabela users). Peça ao administrador para verificar seu cadastro ou tente novamente.';
    case 'network_error':
      return 'Não foi possível carregar seu perfil por falha de conexão com o servidor (verifique sua rede ou se o Supabase está ativo).';
    case 'session_expired':
      return 'Sua sessão expirou. Faça login novamente para continuar.';
    case 'config_error':
      return 'Configuração do Supabase ausente ou inválida neste ambiente.';
    default:
      return null;
  }
}

export function hasUrlAuthParams(): boolean {
  if (typeof window === 'undefined') return false;
  const search = window.location.search;
  const hash = window.location.hash;
  return (
    search.includes('code=') ||
    search.includes('token_hash=') ||
    hash.includes('access_token=') ||
    hash.includes('type=recovery')
  );
}

export function isPasswordRecoveryUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const search = window.location.search;
  const hash = window.location.hash;
  return (
    search.includes('recovery=1') ||
    search.includes('type=recovery') ||
    hash.includes('type=recovery')
  );
}

function getFallbackName(user: SessionUserLike): string {
  const metaName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  if (metaName) return metaName;
  const emailPrefix = user.email?.split('@')[0]?.trim();
  return emailPrefix || 'Membro';
}

function applyNameFallback(profile: Profile, email?: string | null): Profile {
  if (!profile.name || profile.name === 'Usuário Sem Nome') {
    return {
      ...profile,
      name: email?.split('@')[0] || 'Membro',
    };
  }
  return profile;
}

/**
 * Busca o perfil do usuário em `public.users` sem destruir a sessão em falhas transitórias.
 * Se a linha não existir, tenta auto-provisionar com cargo 'public' (caso permitido pelo RLS).
 */
export async function resolveUserProfile(user: SessionUserLike): Promise<ProfileResolution> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    if (isNetworkOrServerOfflineError(error.message)) {
      return { status: 'network_error', error: error.message };
    }
    return { status: 'query_error', error: error.message };
  }

  if (data) {
    const normalized = applyNameFallback(data as Profile, user.email);
    useProfileStore.getState().setProfile(normalized);
    return { status: 'ok', profile: normalized };
  }

  // Perfil não encontrado em public.users: tenta auto-provisionar com role 'public'
  //
  // TODO(auth): manter este upsert enquanto o trigger on_auth_user_created de produção usar a
  // função antiga (há contas do Auth sem linha em users). Quando o trigger novo
  // (supabase/migrations/20261201_ensure_auth_profile_sync.sql) estiver aplicado, apagar este
  // bloco: ele é o único ponto do cliente que cria o perfil e grava `role: 'public'`, e o
  // hotfix de segurança vai bloquear a escrita de `role` pelo cliente.
  const fallbackName = getFallbackName(user);
  const { data: created, error: insertError } = await supabase
    .from('users')
    .upsert(
      {
        id: user.id,
        email: user.email ?? '',
        name: fallbackName,
        role: 'public',
      },
      { onConflict: 'id' },
    )
    .select('*')
    .maybeSingle();

  if (!insertError && created) {
    const normalized = applyNameFallback(created as Profile, user.email);
    useProfileStore.getState().setProfile(normalized);
    return { status: 'ok', profile: normalized };
  }

  if (insertError && isNetworkOrServerOfflineError(insertError.message)) {
    return { status: 'network_error', error: insertError.message };
  }

  return { status: 'profile_missing' };
}

/**
 * Aguarda brevemente o processamento de tokens/PKCE na URL (ex: recuperação de senha)
 * antes de declarar que o usuário não possui sessão.
 */
async function getSessionWithRecoveryWait() {
  const first = await supabase.auth.getSession();
  if (first.data.session || !hasUrlAuthParams()) {
    return first;
  }

  await new Promise((resolve) => setTimeout(resolve, 600));
  return supabase.auth.getSession();
}

export async function authenticateSession(options?: AccessOptions): Promise<AuthSessionResult> {
  if (!isSupabaseConfigured) {
    return { status: 'unauthenticated', reason: 'config_error' };
  }

  const {
    data: { session },
    error: sessionError,
  } = await getSessionWithRecoveryWait();
  if (sessionError) {
    if (isNetworkOrServerOfflineError(sessionError.message)) {
      return { status: 'network_error', error: sessionError.message };
    }
    return { status: 'unauthenticated', reason: 'session_expired' };
  }

  if (!session) {
    return { status: 'unauthenticated' };
  }

  const resolution = await resolveUserProfile(session.user);
  if (resolution.status === 'network_error' || resolution.status === 'query_error') {
    return { status: 'network_error', error: resolution.error };
  }
  if (resolution.status === 'profile_missing') {
    return { status: 'profile_missing' };
  }

  const { profile } = resolution;
  if (!canAccess(profile.role, options)) {
    return { status: 'forbidden', profile };
  }

  return { status: 'ok', profile, userId: session.user.id };
}

export async function signOutClean(): Promise<void> {
  useProfileStore.getState().clearProfile();
  await supabase.auth.signOut();
}

/**
 * Trata resultados não-autorizados ou erros de rede sem causar logout silencioso.
 * Retorna mensagem de erro se for falha de conexão (preservando a sessão para tentar novamente),
 * ou null quando o redirecionamento já foi executado.
 */
export async function handleFailedAuthSession(
  result: Exclude<AuthSessionResult, { status: 'ok' }>,
  navigate: (to: string) => void,
): Promise<string | null> {
  if (result.status === 'network_error') {
    return translateAuthError(result.error);
  }
  if (result.status === 'profile_missing') {
    await signOutClean();
    navigate('/login?reason=profile_missing');
    return null;
  }
  if (result.status === 'forbidden') {
    navigate('/dashboard');
    return null;
  }
  navigate(result.reason ? `/login?reason=${result.reason}` : '/login');
  return null;
}


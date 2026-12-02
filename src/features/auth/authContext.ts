import { createContext } from 'react';
import type { AuthRedirectReason } from '../../lib/auth';
import type { Profile } from '../../types';

export type AuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'profile_missing'
  | 'network_error';

/**
 * Por que não há sessão. `signed_out` é o "Sair" do próprio usuário: ele vai para a Home e não
 * para o login. Os demais motivos viram `?reason=` na tela de login.
 */
export type UnauthenticatedReason = AuthRedirectReason | 'signed_out';

export interface RefreshOptions {
  /**
   * Revalida o perfil sem passar por `loading`, então a tela continua montada. Se a rede falhar
   * nessa revalidação, vale o perfil que já estava na tela.
   */
  silent?: boolean;
}

export interface AuthContextValue {
  status: AuthStatus;
  /** Só existe quando `status` é `authenticated`. */
  profile: Profile | null;
  /** Mensagem técnica da falha, quando `status` é `network_error`. */
  error: string | null;
  /** Motivo, quando `status` é `unauthenticated`. */
  reason: UnauthenticatedReason | null;
  /** Busca a sessão e o perfil de novo (o "tentar de novo"). Devolve o perfil, se houver. */
  refresh: (options?: RefreshOptions) => Promise<Profile | null>;
  /** Encerra a sessão. As rotas protegidas mandam o usuário para a Home. */
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

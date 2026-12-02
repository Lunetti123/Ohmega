import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { authenticateSession, signOutClean, type SessionUserLike } from '../../lib/auth';
import { useProfileStore } from '../../stores/useProfileStore';
import type { Profile } from '../../types';
import { syncAuthEmail } from './api';
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
  type RefreshOptions,
  type UnauthenticatedReason,
} from './authContext';

interface AuthState {
  status: AuthStatus;
  error: string | null;
  reason: UnauthenticatedReason | null;
}

const LOADING: AuthState = { status: 'loading', error: null, reason: null };
const AUTHENTICATED: AuthState = { status: 'authenticated', error: null, reason: null };
const UNAUTHENTICATED: AuthState = { status: 'unauthenticated', error: null, reason: null };
const SESSION_EXPIRED: AuthState = {
  status: 'unauthenticated',
  error: null,
  reason: 'session_expired',
};
const SIGNED_OUT: AuthState = { status: 'unauthenticated', error: null, reason: 'signed_out' };

function getInitialState(): AuthState {
  if (isSupabaseConfigured) return LOADING;
  return { status: 'unauthenticated', error: null, reason: 'config_error' };
}

interface ResolveOptions extends RefreshOptions {
  /** Usuário da sessão que disparou a resolução; serve para sincronizar o e-mail. */
  sessionUser?: SessionUserLike;
}

/**
 * Fonte única do estado de autenticação do app (status, perfil, refresh e signOut).
 *
 * - Há uma só assinatura de onAuthStateChange, criada uma vez.
 * - O callback do Supabase é síncrono de propósito. O cliente segura um lock enquanto o evento
 *   roda, e um `await` em outra chamada dele aí dentro pode travar o app. O que fala com o
 *   Supabase (buscar o perfil, sincronizar o e-mail) vai para um setTimeout(..., 0): ver `defer`.
 * - O perfil mora no useProfileStore (resolveUserProfile o grava, a tela de Perfil o atualiza).
 *   Aqui fica só o status. As rotas protegidas leem tudo por useAuth().
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const profile = useProfileStore(store => store.profile);
  const [state, setState] = useState<AuthState>(getInitialState);

  // Lidos pelo callback do Supabase, que é criado uma vez e não pode ficar com valor velho.
  const stateRef = useRef(state);
  const navigateRef = useRef(navigate);
  const mountedRef = useRef(false);
  /** Numera as resoluções: só a mais recente grava o resultado. */
  const requestRef = useRef(0);
  /** Usuário cuja resolução já foi pedida e ainda não terminou (evita pedir duas vezes). */
  const pendingUserRef = useRef<string | null>(null);
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  const update = useCallback((next: AuthState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  /** Roda `task` depois que o callback do Supabase terminou. */
  const defer = useCallback((task: () => void) => {
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      if (mountedRef.current) task();
    }, 0);
    timersRef.current.add(timer);
  }, []);

  const resolve = useCallback(
    async (options: ResolveOptions = {}): Promise<Profile | null> => {
      const request = ++requestRef.current;
      if (!options.silent) update(LOADING);

      const result = await authenticateSession();
      const currentProfile = () => useProfileStore.getState().profile;

      if (!mountedRef.current || request !== requestRef.current) {
        // Outra resolução (ou o logout) passou na frente: este resultado não vale mais.
        return stateRef.current.status === 'authenticated' ? currentProfile() : null;
      }

      switch (result.status) {
        case 'ok':
        case 'forbidden': // só ocorre com opções de cargo, que não pedimos aqui
          update(AUTHENTICATED);
          if (options.sessionUser) void syncAuthEmail(options.sessionUser, result.profile);
          return result.profile;
        case 'network_error':
          // Revalidação em segundo plano sem rede: continua valendo o perfil que já estava.
          if (options.silent) return currentProfile();
          update({ status: 'network_error', error: result.error, reason: null });
          return null;
        case 'profile_missing':
          update({ status: 'profile_missing', error: null, reason: null });
          return null;
        case 'unauthenticated':
          update({ status: 'unauthenticated', error: null, reason: result.reason ?? null });
          return null;
      }
    },
    [update],
  );

  /** Começa a resolver o perfil de uma sessão, a não ser que ela já esteja resolvida. */
  const startSession = useCallback(
    (session: Session) => {
      const user = session.user;
      // O Supabase repete SIGNED_IN quando a aba volta a ficar visível: não é login novo.
      const alreadyAuthenticated =
        stateRef.current.status === 'authenticated' &&
        useProfileStore.getState().profile?.id === user.id;
      if (alreadyAuthenticated || pendingUserRef.current === user.id) return;

      pendingUserRef.current = user.id;
      update(LOADING);
      defer(() => {
        void resolve({ sessionUser: user }).finally(() => {
          if (pendingUserRef.current === user.id) pendingUserRef.current = null;
        });
      });
    },
    [defer, resolve, update],
  );

  useEffect(() => {
    mountedRef.current = true;
    const timers = timersRef.current;

    if (!isSupabaseConfigured) {
      return () => {
        mountedRef.current = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // ATENÇÃO: nada de `async` nem de chamada ao Supabase com await neste callback.
      switch (event) {
        case 'INITIAL_SESSION':
          if (session) startSession(session);
          else update(UNAUTHENTICATED);
          break;
        case 'SIGNED_IN':
          if (session) startSession(session);
          break;
        case 'PASSWORD_RECOVERY':
          navigateRef.current('/profile?recovery=1');
          if (session) startSession(session);
          break;
        case 'USER_UPDATED':
          if (session) {
            defer(() => {
              const current = useProfileStore.getState().profile;
              if (current) void syncAuthEmail(session.user, current);
            });
          }
          break;
        case 'SIGNED_OUT': {
          requestRef.current++;
          pendingUserRef.current = null;
          useProfileStore.getState().clearProfile();
          const { status, reason } = stateRef.current;
          if (status === 'unauthenticated' && reason === 'signed_out') break; // foi o "Sair"
          // Se havia alguém logado, a sessão acabou por fora (expirou ou saiu em outra aba).
          update(status === 'authenticated' ? SESSION_EXPIRED : UNAUTHENTICATED);
          break;
        }
        default:
          break; // TOKEN_REFRESHED e os demais não mudam o perfil
      }
    });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    };
  }, [defer, startSession, update]);

  const refresh = useCallback((options?: RefreshOptions) => resolve(options), [resolve]);

  const signOut = useCallback(async () => {
    requestRef.current++;
    pendingUserRef.current = null;
    // Troca o estado antes de sair: as rotas protegidas já mandam para a Home e nenhuma tela
    // fica sem perfil por um instante.
    update(SIGNED_OUT);
    await signOutClean();
  }, [update]);

  // Status "authenticated" sem perfil na store só acontece no meio de uma troca: vale como loading.
  const status: AuthStatus =
    state.status === 'authenticated' && !profile ? 'loading' : state.status;

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      profile: status === 'authenticated' ? profile : null,
      error: state.error,
      reason: state.reason,
      refresh,
      signOut,
    }),
    [status, profile, state.error, state.reason, refresh, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

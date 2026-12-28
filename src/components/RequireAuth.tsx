import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import type { UnauthenticatedReason } from '../features/auth/authContext';
import { signOutClean, translateAuthError } from '../lib/auth';
import { canAccess, type AccessOptions } from '../lib/permissions';
import { GUEST_EVALUATION_PROFILE, isPublicEvaluationMode } from '../lib/publicMode';
import AuthErrorScreen from './AuthErrorScreen';
import PageLoader from './PageLoader';

/** Para onde mandar quem não tem sessão. */
function getLoginPath(reason: UnauthenticatedReason | null): string {
  if (reason === 'signed_out') return '/';
  return reason ? `/login?reason=${reason}` : '/login';
}

/**
 * Conta autenticada sem linha em `users`: encerra a sessão e volta ao login com o motivo.
 * O redirecionamento acontece primeiro para a tela de login já abrir com a mensagem.
 */
function ProfileMissingRedirect() {
  useEffect(() => {
    void signOutClean();
  }, []);

  return <Navigate to="/login?reason=profile_missing" replace />;
}

/**
 * O cargo de quem está logado não passa pelas opções da rota. Antes de mandar para o Dashboard,
 * confere o perfil no servidor: o cargo pode ter mudado depois do login (a conta foi aprovada,
 * por exemplo) e o perfil guardado ficou velho.
 */
function ForbiddenRedirect({ options }: { options: AccessOptions }) {
  const { refresh } = useAuth();
  const [confirmed, setConfirmed] = useState(false);
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    let active = true;
    void refresh({ silent: true }).then(fresh => {
      if (!active) return;
      // Se o cargo novo passa, o RequireAuth libera a rota sozinho quando o perfil chegar.
      if (fresh && canAccess(fresh.role, optionsRef.current)) return;
      setConfirmed(true);
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  return confirmed ? <Navigate to="/dashboard" replace /> : <PageLoader />;
}

/**
 * Elemento de rota que só deixa passar quem está logado (e, se pedido, com o cargo certo).
 * Use como rota de layout: `<Route element={<RequireAuth blockPublic />}>...</Route>`.
 *
 * - carregando: mostra o PageLoader;
 * - sem sessão: vai para /login (com ?reason= quando houver; o "Sair" vai para a Home);
 * - falha de rede: mostra a tela de erro com "Tentar novamente" e "Voltar ao Login";
 * - perfil ausente: encerra a sessão e vai para /login?reason=profile_missing;
 * - cargo sem permissão: vai para /dashboard.
 */
export default function RequireAuth({ blockPublic, allowedRoles }: AccessOptions) {
  const { status, profile, error, reason, refresh } = useAuth();
  const navigate = useNavigate();

  if (
    isPublicEvaluationMode() &&
    (status === 'unauthenticated' || status === 'network_error' || status === 'profile_missing')
  ) {
    if (canAccess(GUEST_EVALUATION_PROFILE.role, { blockPublic, allowedRoles })) {
      return <Outlet />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  switch (status) {
    case 'loading':
      return <PageLoader />;

    case 'network_error':
      return (
        <AuthErrorScreen
          message={translateAuthError(error ?? '')}
          onRetry={() => {
            void refresh();
          }}
          onBackToLogin={() => {
            // Navega antes de sair: o logout muda o estado e a tela de login precisa abrir já com o motivo.
            navigate('/login?reason=network_error', { replace: true });
            void signOutClean();
          }}
        />
      );

    case 'profile_missing':
      return <ProfileMissingRedirect />;

    case 'unauthenticated':
      return <Navigate to={getLoginPath(reason)} replace />;

    case 'authenticated':
      if (canAccess(profile?.role, { blockPublic, allowedRoles })) return <Outlet />;
      return <ForbiddenRedirect options={{ blockPublic, allowedRoles }} />;
  }
}

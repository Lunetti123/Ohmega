import { useContext } from 'react';
import type { Profile } from '../../types';
import { GUEST_EVALUATION_PROFILE, isPublicEvaluationMode } from '../../lib/publicMode';
import { AuthContext, type AuthContextValue } from './authContext';

/** Estado da autenticação: status, perfil, `refresh` e `signOut`. */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth precisa ser usado dentro de <AuthProvider>.');
  }
  return value;
}

/**
 * Perfil de quem está logado, sem precisar checar `null`. Só vale para telas e componentes
 * dentro de <RequireAuth>, onde o perfil sempre existe (ou usa o perfil institucional de consulta
 * quando o modo público de avaliação está ativo).
 */
export function useProfile(): Profile {
  const { profile } = useAuth();
  if (profile) {
    return profile;
  }
  if (isPublicEvaluationMode()) {
    return GUEST_EVALUATION_PROFILE;
  }
  throw new Error('useProfile só funciona dentro de <RequireAuth> (não há perfil carregado).');
}

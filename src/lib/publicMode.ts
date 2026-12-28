import type { Profile } from '../types';

/**
 * Caminho público oficial do Regimento Interno / Diretrizes de Gerenciamento (PDF).
 */
export const REGIMENTO_INTERNO_PDF_URL = '/docs/regimento-interno-ohmega.pdf';

/**
 * Modo de acesso público temporário para avaliação institucional (editais / bancas).
 * Quando ativo (`true`), o site não exige login e senha para navegar pelo painel,
 * consultar projetos e utilizar o sistema de agendamento do laboratório.
 * Para reativar a exigência de login após a avaliação, basta alterar para `false`.
 */
const DEFAULT_PUBLIC_EVALUATION_MODE = true;

let overrideForTests: boolean | null = null;

export function isPublicEvaluationMode(): boolean {
  if (overrideForTests !== null) return overrideForTests;
  return DEFAULT_PUBLIC_EVALUATION_MODE;
}

export function setPublicEvaluationModeForTests(enabled: boolean | null): void {
  overrideForTests = enabled;
}

export const GUEST_PROFILE_ID = '00000000-0000-0000-0000-000000000000';

export const GUEST_EVALUATION_PROFILE: Profile = {
  id: GUEST_PROFILE_ID,
  name: 'Acesso Público Institucional',
  email: 'ohmega.ufmt@gmail.com',
  role: 'member',
  avatar_url: null,
  joined_project_at: null,
  notif_push: false,
  notif_email: false,
  created_at: '2026-01-01T00:00:00Z',
};

export function isGuestProfile(profile: Profile | null | undefined): boolean {
  return !profile || profile.id === GUEST_PROFILE_ID;
}

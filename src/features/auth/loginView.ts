/**
 * Textos e regras da tela de login, sem React. A tela tem três modos: entrar, criar conta e
 * recuperar senha. Quem recupera senha nunca está criando conta (`isForgotPassword` e `isSignUp`
 * não ficam ligados juntos).
 */

export interface LoginMode {
  isSignUp: boolean;
  isForgotPassword: boolean;
}

export function getTitle({ isSignUp, isForgotPassword }: LoginMode): string {
  if (isForgotPassword) return 'Recuperar senha';
  if (isSignUp) return 'Criar conta';
  return 'Entrar';
}

export function getSubtitle({ isSignUp, isForgotPassword }: LoginMode): string {
  if (isForgotPassword) return 'Informe seu e-mail e enviaremos um link para criar uma nova senha.';
  if (isSignUp) return 'Informe nome, e-mail e senha. Um administrador precisa aprovar seu acesso.';
  return 'Entre com seu e-mail e senha.';
}

export function getSubmitLabel(
  { isSignUp, isForgotPassword }: LoginMode,
  loading: boolean,
): string {
  if (loading) {
    if (isForgotPassword) return 'Enviando...';
    return isSignUp ? 'Criando conta...' : 'Entrando...';
  }
  if (isForgotPassword) return 'Enviar link de recuperação';
  return isSignUp ? 'Criar conta' : 'Entrar';
}

export const MISSING_FIELDS_MESSAGE = 'Preencha todos os campos para continuar.';
export const MISSING_EMAIL_MESSAGE = 'Informe seu e-mail para receber o link de recuperação.';
export const RESET_SENT_MESSAGE =
  'Link de recuperação enviado. Verifique seu e-mail, inclusive a pasta de spam.';
export const PROFILE_MISSING_FALLBACK_MESSAGE =
  'Seu perfil não foi encontrado. Peça a um administrador para verificar seu cadastro.';

/** Para onde o link de recuperação leva: o perfil, no modo de trocar a senha. */
export function getRecoveryRedirect(origin: string): string {
  return origin + '/profile?recovery=1';
}

/** Mensagem de campo faltando (entrar ou criar conta), ou `null`. O nome só é exigido na criação. */
export function validateLoginFields(fields: {
  email: string;
  password: string;
  name: string;
  isSignUp: boolean;
}): string | null {
  if (!fields.email || !fields.password || (fields.isSignUp && !fields.name)) {
    return MISSING_FIELDS_MESSAGE;
  }
  return null;
}

/** O aviso depois de criar a conta: com sessão só falta a aprovação; sem sessão falta confirmar o e-mail. */
export function getSignUpMessage(hasSession: boolean): string {
  return hasSession
    ? 'Conta criada. Um administrador precisa aprovar seu acesso.'
    : 'Conta criada. Confirme seu e-mail pelo link que enviamos (veja também o spam). Depois, um administrador precisa aprovar seu acesso.';
}

/** O erro do login é de rede quando a mensagem fala em `fetch`: aí vale testar o servidor de novo. */
export function isFetchFailure(rawMessage: string): boolean {
  return rawMessage.toLowerCase().includes('fetch');
}

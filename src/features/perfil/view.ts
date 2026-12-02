import { getRoleLabel, type RoleInput } from '../../lib/permissions';
import type { CamposPerfil } from './api';

export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_AVATAR_MB = 2;

/** Mensagem de erro da foto de perfil (formato ou tamanho), ou `null` se ela pode subir. */
export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Formato inválido! Use apenas JPG, PNG, WebP ou GIF. 📸';
  }
  if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
    return `A foto é pesada demais! Máximo de ${MAX_AVATAR_MB}MB. Tenta comprimir antes. 📸`;
  }
  return null;
}

/** Mensagem de erro da troca de senha, ou `null` se os dois campos estão certos. */
export function validatePasswordChange(
  newPassword: string,
  confirmPassword: string,
): string | null {
  if (!newPassword || !confirmPassword) return 'Preenche as duas senhas, engenheiro!';
  if (newPassword.length < 6) {
    return 'Senha mais fraca que resistor queimado! Mínimo 6 caracteres.';
  }
  if (newPassword !== confirmPassword) return 'As senhas não batem! Confere aí. 🔌';
  return null;
}

/** O que vai para `users` ao salvar: a data de entrada só entra se foi preenchida. */
export function buildProfileUpdate(
  name: string,
  avatarUrl: string,
  joinedProjectAt: string,
): CamposPerfil {
  const update: CamposPerfil = { name, avatar_url: avatarUrl };
  if (joinedProjectAt) update.joined_project_at = joinedProjectAt;
  return update;
}

/** Nome e cor do selo do cargo. Só developer, admin e integrante têm cor própria; os demais saem em amarelo. */
export function getRoleBadge(role: RoleInput): { label: string; color: string } {
  const label = getRoleLabel(role);
  switch (role) {
    case 'developer':
      return { label, color: 'text-purple-400 bg-purple-400/10 border-purple-400/30' };
    case 'admin':
      return { label, color: 'text-red-400 bg-red-400/10 border-red-400/30' };
    case 'member':
      return { label, color: 'text-ohmega-green bg-ohmega-green/10 border-ohmega-green/30' };
    default:
      return { label, color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30' };
  }
}

/** O push exige HTTPS, que o endereço local não tem. */
export function isLocalhostHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

export interface PushStatus {
  supported: boolean;
  isLocalhost: boolean;
  vapidConfigured: boolean;
  /** `default`, `granted`, `denied` ou `unsupported`. */
  permission: string;
  active: boolean;
}

/** A frase de apoio do cartão de notificações do site, conforme o que impede ou permite o push. */
export function getPushHelpText({
  supported,
  isLocalhost,
  vapidConfigured,
  permission,
  active,
}: PushStatus): string {
  if (!supported) return 'Seu navegador não suporta notificações push.';
  if (isLocalhost) return '🔒 Disponível apenas no site publicado (requer HTTPS).';
  if (!vapidConfigured) {
    return '⚙️ Adicione VITE_VAPID_PUBLIC_KEY no Vercel → Settings → Env Vars e faça redeploy.';
  }
  if (permission === 'denied')
    return '🚫 Permissão bloqueada — libere nas configurações do navegador.';
  if (active) return 'Você receberá alertas mesmo com o site fechado.';
  return 'Receba alertas de comunicados, tarefas e eventos no seu dispositivo.';
}

/** A frase de apoio do cartão de notificações por e-mail. */
export function getEmailHelpText(enabled: boolean, email: string, configured: boolean): string {
  if (enabled) return `Avisos serão enviados para ${email}`;
  if (configured) return 'Receba avisos de comunicados e tarefas direto no seu e-mail.';
  return 'Serviço de e-mail não configurado (fale com o desenvolvedor).';
}

/** A mensagem de notificações é de erro (vermelha) quando fala em permissão negada ou erro. */
export function isNotifError(message: string): boolean {
  return message.includes('negada') || message.includes('Erro');
}

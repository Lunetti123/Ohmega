import { useEffect, useState } from 'react';
import { isEmailConfigured, sendWelcomeEmail } from '../../lib/email';
import {
  getPushPermission,
  hasPushSubscription,
  isVapidConfigured,
  requestPushPermission,
  setEmailNotification,
  showLocalNotification,
  subscribeToPush,
  unsubscribeFromPush,
} from '../../lib/notifications';
import type { Profile } from '../../types';
import { setPushFlag } from './api';
import { isLocalhostHost } from './view';

/** Tempo máximo esperando o service worker dizer se o push está ligado. */
const PUSH_CHECK_TIMEOUT_MS = 3000;

/** O estado atual do push, com prazo para não travar a tela se o service worker não estiver registrado. */
async function detectPushActive(): Promise<boolean> {
  try {
    return await Promise.race([
      hasPushSubscription(),
      new Promise<boolean>(resolve => setTimeout(() => resolve(false), PUSH_CHECK_TIMEOUT_MS)),
    ]);
  } catch {
    return false;
  }
}

interface Params {
  profile: Profile;
  /** Nome que está no formulário agora; vai no e-mail de boas-vindas. */
  name: string;
}

/**
 * Notificações da conta: push do site e e-mail. `loading` fica ligado até a checagem do push
 * terminar (a tela só abre depois).
 */
export function useNotificacoes({ profile, name }: Params) {
  const [loading, setLoading] = useState(true);
  const [pushPermission, setPushPermission] = useState<string>(() => getPushPermission());
  const [pushActive, setPushActive] = useState(false);
  const [emailNotif, setEmailNotif] = useState(profile.notif_email ?? false);
  const [togglingPush, setTogglingPush] = useState(false);
  const [togglingEmail, setTogglingEmail] = useState(false);
  const [notifMsg, setNotifMsg] = useState('');

  const userEmail = profile.email || '';
  const isLocalhost = typeof window !== 'undefined' && isLocalhostHost(window.location.hostname);

  useEffect(() => {
    let active = true;
    // Estado atual do push (com timeout para não travar se SW não estiver registrado)
    detectPushActive().then(pushOn => {
      if (!active) return;
      setPushActive(pushOn);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleTogglePush = async () => {
    // Push não funciona em localhost — exige HTTPS (produção)
    if (!pushActive && isLocalhost) {
      setNotifMsg(
        '🔒 Notificações push só funcionam no site publicado (Vercel/HTTPS). No localhost não é possível por limitação do browser.',
      );
      return;
    }
    if (!pushActive && !isVapidConfigured()) {
      setNotifMsg(
        '⚙️ Chave VAPID não configurada no servidor. Adicione VITE_VAPID_PUBLIC_KEY nas variáveis de ambiente do Vercel e faça um novo deploy.',
      );
      return;
    }

    setTogglingPush(true);
    setNotifMsg('');
    try {
      if (pushActive) {
        await unsubscribeFromPush(profile.id);
        await setPushFlag(profile.id, false);
        setPushActive(false);
        setNotifMsg('Notificações do site desativadas.');
      } else {
        const permission = await requestPushPermission();
        setPushPermission(permission);
        if (permission !== 'granted') {
          setNotifMsg('Permissão negada. Libere nas configurações do navegador e tente novamente.');
          return;
        }
        const ok = await subscribeToPush(profile.id);
        if (ok) {
          await setPushFlag(profile.id, true);
          setPushActive(true);
          setNotifMsg('Notificações ativadas! 🔔');
          showLocalNotification(
            'Ohmega ⚡',
            'Notificações ativadas! Você será avisado das novidades.',
            '/dashboard',
          );
        } else {
          setNotifMsg('Não foi possível ativar. Tente no site publicado (ohmega.vercel.app).');
        }
      }
    } finally {
      setTogglingPush(false);
    }
  };

  const handleToggleEmail = async () => {
    setTogglingEmail(true);
    setNotifMsg('');
    const next = !emailNotif;
    const ok = await setEmailNotification(profile.id, next);
    if (ok) {
      setEmailNotif(next);
      if (next) {
        setNotifMsg('Notificações por e-mail ativadas! ✉️');
        // Enviar email de boas-vindas se EmailJS configurado
        if (isEmailConfigured()) {
          sendWelcomeEmail(userEmail, name || 'Membro');
        }
      } else {
        setNotifMsg('Notificações por e-mail desativadas.');
      }
    } else {
      setNotifMsg('Erro ao salvar preferência de e-mail.');
    }
    setTogglingEmail(false);
  };

  return {
    loading,
    pushPermission,
    pushActive,
    emailNotif,
    togglingPush,
    togglingEmail,
    notifMsg,
    isLocalhost,
    handleTogglePush,
    handleToggleEmail,
  };
}

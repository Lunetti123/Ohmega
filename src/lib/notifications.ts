import { supabase } from './supabase';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '';


/** Verifica se a VAPID key está configurada */
export function isVapidConfigured(): boolean {
  return !!VAPID_PUBLIC_KEY;
}

/** Verifica se o browser suporta push */
export function isPushSupported(): boolean {
  return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
}

/** Retorna o estado atual da permissão */
export function getPushPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

/** Pede permissão ao usuário (abre o diálogo do browser) */
export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) return 'denied';
  return await Notification.requestPermission();
}

/** Cria/atualiza subscription e salva no Supabase */
export async function subscribeToPush(userId: string): Promise<boolean> {
  if (!VAPID_PUBLIC_KEY) {
    if (import.meta.env.DEV) console.warn('[Ohmega] VITE_VAPID_PUBLIC_KEY não configurada. Push desativado.');
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    const rawKey = new Uint8Array([...window.atob(
      (VAPID_PUBLIC_KEY + '='.repeat((4 - VAPID_PUBLIC_KEY.length % 4) % 4))
        .replace(/-/g, '+').replace(/_/g, '/')
    )].map(c => c.charCodeAt(0)));

    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: rawKey,
    });

    const json = subscription.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
    const { error } = await supabase.from('push_subscriptions').upsert({
      user_id: userId,
      endpoint:  json.endpoint,
      p256dh:    json.keys.p256dh,
      auth:      json.keys.auth,
      user_agent: navigator.userAgent.slice(0, 200),
    }, { onConflict: 'endpoint' });

    return !error;
  } catch (e) {
    if (import.meta.env.DEV) console.error('[Ohmega] Falha ao criar subscription push:', e);
    return false;
  }
}

/** Remove subscription do browser e do Supabase */
export async function unsubscribeFromPush(userId: string): Promise<boolean> {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      await supabase.from('push_subscriptions').delete()
        .eq('user_id', userId)
        .eq('endpoint', endpoint);
    }
    return true;
  } catch (e) {
    if (import.meta.env.DEV) console.error('[Ohmega] Falha ao remover subscription:', e);
    return false;
  }
}

/** Verifica se o usuário já tem subscription ativa */
export async function hasPushSubscription(): Promise<boolean> {
  if (!isPushSupported()) return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  return !!sub;
}

/** Salva preferência de e-mail no perfil do usuário */
export async function setEmailNotification(userId: string, enabled: boolean): Promise<boolean> {
  const { error } = await supabase.from('users').update({ notif_email: enabled }).eq('id', userId);
  return !error;
}

/** Envia uma notificação de teste local (sem push server) para testar permissão */
export function showLocalNotification(title: string, body: string, url?: string) {
  if (Notification.permission !== 'granted') return;
  const n = new Notification(title, {
    body,
    icon: '/pwa-192.png',
    badge: '/pwa-192.png',
  });
  if (url) n.onclick = () => { window.focus(); window.location.href = url; };
}

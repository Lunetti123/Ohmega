import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = Boolean(rawUrl && rawKey && isValidHttpUrl(rawUrl));

export const supabaseConfigError = !isSupabaseConfigured
  ? 'Configuração do Supabase ausente ou inválida (verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).'
  : null;

export const supabaseUrl = isSupabaseConfigured ? rawUrl : 'https://invalid-config.supabase.co';
const supabaseAnonKey = isSupabaseConfigured ? rawKey : 'invalid-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface ConnectivityStatus {
  ok: boolean;
  reason?: 'not_configured' | 'unreachable' | 'http_error';
  detail?: string;
}

/**
 * Verifica se o servidor do Supabase está acessível (DNS + HTTPS).
 * Qualquer resposta HTTP não-5xx do endpoint /auth/v1/settings confirma que o projeto está online.
 */
export async function checkSupabaseConnectivity(timeoutMs = 5000): Promise<ConnectivityStatus> {
  if (!isSupabaseConfigured) {
    return {
      ok: false,
      reason: 'not_configured',
      detail: supabaseConfigError ?? 'Supabase não configurado.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      method: 'GET',
      headers: { apikey: supabaseAnonKey },
      signal: controller.signal,
    });

    if (response.status >= 500) {
      return {
        ok: false,
        reason: 'http_error',
        detail: `Servidor Supabase respondeu com erro HTTP ${response.status}.`,
      };
    }

    return { ok: true };
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : 'Falha de rede desconhecida.';
    return {
      ok: false,
      reason: 'unreachable',
      detail,
    };
  } finally {
    clearTimeout(timer);
  }
}

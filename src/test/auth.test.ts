import { describe, it, expect, vi, beforeEach } from 'vitest';

const {
  mockGetSession,
  mockSignOut,
  mockFrom,
  mockMaybeSingleSelect,
  mockMaybeSingleUpsert,
} = vi.hoisted(() => {
  const mockMaybeSingleSelect = vi.fn();
  const mockMaybeSingleUpsert = vi.fn();
  const mockEq = vi.fn(() => ({ maybeSingle: mockMaybeSingleSelect }));
  const mockSelect = vi.fn(() => ({ eq: mockEq }));
  const mockUpsertSelect = vi.fn(() => ({ maybeSingle: mockMaybeSingleUpsert }));
  const mockUpsert = vi.fn(() => ({ select: mockUpsertSelect }));
  const mockFrom = vi.fn(() => ({
    select: mockSelect,
    upsert: mockUpsert,
  }));

  return {
    mockGetSession: vi.fn(),
    mockSignOut: vi.fn(),
    mockFrom,
    mockMaybeSingleSelect,
    mockMaybeSingleUpsert,
  };
});

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: mockGetSession,
      signOut: mockSignOut,
    },
    from: mockFrom,
  },
}));

import {
  normalizeEmail,
  extractErrorMessage,
  isNetworkOrServerOfflineError,
  translateAuthError,
  getAuthRedirectMessage,
  hasUrlAuthParams,
  isPasswordRecoveryUrl,
  resolveUserProfile,
  authenticateSession,
  signOutClean,
} from '../lib/auth';
import { useProfileStore } from '../stores/useProfileStore';

describe('auth helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProfileStore.getState().clearProfile();
  });

  describe('normalizeEmail', () => {
    it('trims whitespace and lowercases email', () => {
      expect(normalizeEmail('  LucasCites2@Gmail.COM  ')).toBe('lucascites2@gmail.com');
    });
  });

  describe('extractErrorMessage', () => {
    it('extracts string errors and Error/object messages', () => {
      expect(extractErrorMessage('direct error')).toBe('direct error');
      expect(extractErrorMessage(new Error('Failed to fetch'))).toBe('Failed to fetch');
      expect(extractErrorMessage({ message: 'AuthApiError' })).toBe('AuthApiError');
      expect(extractErrorMessage(null)).toBe('');
    });
  });

  describe('isNetworkOrServerOfflineError', () => {
    it('detects fetch/DNS/network failures', () => {
      expect(isNetworkOrServerOfflineError('TypeError: Failed to fetch')).toBe(true);
      expect(isNetworkOrServerOfflineError('net::ERR_NAME_NOT_RESOLVED')).toBe(true);
      expect(isNetworkOrServerOfflineError('NetworkError when attempting to fetch resource')).toBe(true);
      expect(isNetworkOrServerOfflineError('Invalid login credentials')).toBe(false);
    });
  });

  describe('translateAuthError', () => {
    it('translates network errors with Supabase paused hint', () => {
      const msg = translateAuthError('TypeError: Failed to fetch');
      expect(msg).toContain('Supabase');
      expect(msg).toContain('pausado');
    });

    it('translates invalid credentials, unconfirmed email, and rate limit', () => {
      expect(translateAuthError('Invalid login credentials')).toContain('E-mail ou senha incorretos');
      expect(translateAuthError('Email not confirmed')).toContain('confirmar o e-mail');
      expect(translateAuthError('Email rate limit exceeded')).toBe(
        'Muitas tentativas. Aguarde um minuto e tente de novo.',
      );
    });

    it('states the current minimum password length (6, the same Profile enforces)', () => {
      expect(translateAuthError('Password should be at least 6 characters.')).toBe(
        'A senha precisa ter pelo menos 6 caracteres.',
      );
    });

    it('falls back to a message that says what to do and points to the software team', () => {
      expect(translateAuthError('algo inesperado')).toBe(
        'Não foi possível concluir agora. Tente de novo; se continuar, avise a equipe de software.',
      );
    });

    it('keeps every message serious: no emoji, no jokes, no gendered address', () => {
      const raw = [
        'TypeError: Failed to fetch',
        'Invalid login credentials',
        'User already registered',
        'Password should be at least 6 characters.',
        'Email rate limit exceeded',
        'Unable to validate email address: invalid format',
        'Email not confirmed',
        'Signup is disabled',
        'algo inesperado',
      ];
      for (const msg of raw) {
        const text = translateAuthError(msg);
        expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
        expect(text).not.toMatch(/curto-circuito|circuito aberto|engenheiro|secret|calma lá/i);
      }
    });
  });

  describe('getAuthRedirectMessage', () => {
    it('returns explicit messages for known redirect reasons', () => {
      expect(getAuthRedirectMessage('profile_missing')).toContain('tabela users');
      expect(getAuthRedirectMessage('network_error')).toContain('falha de conexão');
      expect(getAuthRedirectMessage('session_expired')).toContain('sessão expirou');
      expect(getAuthRedirectMessage('unknown')).toBeNull();
      expect(getAuthRedirectMessage(null)).toBeNull();
    });

    it('has no emoji or jokes in any redirect message', () => {
      for (const reason of ['profile_missing', 'network_error', 'session_expired', 'config_error']) {
        const text = getAuthRedirectMessage(reason) ?? '';
        expect(text).toBeTruthy();
        expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
        expect(text).not.toMatch(/curto-circuito|engenheiro|secret/i);
      }
    });
  });

  describe('URL auth & recovery detection', () => {
    it('detects recovery and PKCE params in window.location', () => {
      window.history.replaceState({}, '', '/profile?recovery=1');
      expect(isPasswordRecoveryUrl()).toBe(true);
      expect(hasUrlAuthParams()).toBe(false);

      window.history.replaceState({}, '', '/profile?code=abc123#type=recovery');
      expect(isPasswordRecoveryUrl()).toBe(true);
      expect(hasUrlAuthParams()).toBe(true);

      window.history.replaceState({}, '', '/dashboard');
      expect(isPasswordRecoveryUrl()).toBe(false);
      expect(hasUrlAuthParams()).toBe(false);
    });
  });

  describe('resolveUserProfile', () => {
    it('returns normalized profile and updates profile store when user exists', async () => {
      mockMaybeSingleSelect.mockResolvedValueOnce({
        data: {
          id: 'u-1',
          name: 'Usuário Sem Nome',
          email: 'lucas@ohmega.dev',
          role: 'admin',
          avatar_url: null,
          joined_project_at: null,
          notif_push: false,
          notif_email: false,
          created_at: '2026-01-01T00:00:00Z',
        },
        error: null,
      });

      const res = await resolveUserProfile({ id: 'u-1', email: 'lucas@ohmega.dev' });
      expect(res.status).toBe('ok');
      if (res.status === 'ok') {
        expect(res.profile.name).toBe('lucas');
        expect(useProfileStore.getState().profile?.id).toBe('u-1');
      }
    });

    it('returns network_error on fetch error without wiping profile', async () => {
      mockMaybeSingleSelect.mockResolvedValueOnce({
        data: null,
        error: { message: 'TypeError: Failed to fetch' },
      });

      const res = await resolveUserProfile({ id: 'u-1', email: 'lucas@ohmega.dev' });
      expect(res).toEqual({
        status: 'network_error',
        error: 'TypeError: Failed to fetch',
      });
    });

    it('auto-provisions missing profile with role public when RLS allows', async () => {
      mockMaybeSingleSelect.mockResolvedValueOnce({ data: null, error: null });
      mockMaybeSingleUpsert.mockResolvedValueOnce({
        data: {
          id: 'u-2',
          name: 'Novo Membro',
          email: 'novo@ohmega.dev',
          role: 'public',
          avatar_url: null,
          joined_project_at: null,
          notif_push: false,
          notif_email: false,
          created_at: '2026-01-01T00:00:00Z',
        },
        error: null,
      });

      const res = await resolveUserProfile({
        id: 'u-2',
        email: 'novo@ohmega.dev',
        user_metadata: { full_name: 'Novo Membro' },
      });

      expect(res.status).toBe('ok');
      if (res.status === 'ok') {
        expect(res.profile.role).toBe('public');
      }
    });

    it('returns profile_missing when row does not exist and insert is blocked', async () => {
      mockMaybeSingleSelect.mockResolvedValueOnce({ data: null, error: null });
      mockMaybeSingleUpsert.mockResolvedValueOnce({
        data: null,
        error: { message: 'new row violates row-level security policy' },
      });

      const res = await resolveUserProfile({ id: 'u-3', email: 'sem@ohmega.dev' });
      expect(res).toEqual({ status: 'profile_missing' });
    });
  });

  describe('authenticateSession & signOutClean', () => {
    it('returns unauthenticated when there is no session', async () => {
      mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null });
      const res = await authenticateSession();
      expect(res).toEqual({ status: 'unauthenticated' });
    });

    it('returns forbidden when blockPublic is true and role is public', async () => {
      mockGetSession.mockResolvedValueOnce({
        data: { session: { user: { id: 'u-4', email: 'wait@ohmega.dev' } } },
        error: null,
      });
      mockMaybeSingleSelect.mockResolvedValueOnce({
        data: {
          id: 'u-4',
          name: 'Aguardando',
          email: 'wait@ohmega.dev',
          role: 'public',
          avatar_url: null,
          joined_project_at: null,
          notif_push: false,
          notif_email: false,
          created_at: '2026-01-01T00:00:00Z',
        },
        error: null,
      });

      const res = await authenticateSession({ blockPublic: true });
      expect(res.status).toBe('forbidden');
    });

    it('applies allowedRoles: forbids a member and lets a listed role through', async () => {
      const row = (role: string) => ({
        data: {
          id: 'u-5',
          name: 'Equipe',
          email: 'equipe@ohmega.dev',
          role,
          avatar_url: null,
          joined_project_at: null,
          notif_push: false,
          notif_email: false,
          created_at: '2026-01-01T00:00:00Z',
        },
        error: null,
      });
      const session = { data: { session: { user: { id: 'u-5', email: 'equipe@ohmega.dev' } } }, error: null };

      mockGetSession.mockResolvedValueOnce(session);
      mockMaybeSingleSelect.mockResolvedValueOnce(row('member'));
      const denied = await authenticateSession({ allowedRoles: ['admin', 'secretario'] });
      expect(denied.status).toBe('forbidden');

      mockGetSession.mockResolvedValueOnce(session);
      mockMaybeSingleSelect.mockResolvedValueOnce(row('secretario'));
      const allowed = await authenticateSession({ allowedRoles: ['admin', 'secretario'] });
      expect(allowed.status).toBe('ok');
    });

    it('signOutClean clears store profile and calls supabase.auth.signOut', async () => {
      useProfileStore.getState().setProfile({
        id: 'u-1',
        name: 'Lucas',
        email: 'lucas@ohmega.dev',
        role: 'developer',
        avatar_url: null,
        joined_project_at: null,
        notif_push: false,
        notif_email: false,
        created_at: '2026-01-01T00:00:00Z',
      });

      await signOutClean();
      expect(useProfileStore.getState().profile).toBeNull();
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
  });
});

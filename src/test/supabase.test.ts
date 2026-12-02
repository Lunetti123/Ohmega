import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('supabase connectivity & config helpers', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('reports not_configured when VITE_SUPABASE_URL is missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');

    const { isSupabaseConfigured, checkSupabaseConnectivity } = await import('../lib/supabase');
    expect(isSupabaseConfigured).toBe(false);

    const status = await checkSupabaseConnectivity();
    expect(status.ok).toBe(false);
    expect(status.reason).toBe('not_configured');
  });

  it('reports ok when /auth/v1/settings responds with HTTP 200', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://demo.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key-value');

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ external: {} }), { status: 200 }),
    ) as typeof fetch;

    const { isSupabaseConfigured, checkSupabaseConnectivity } = await import('../lib/supabase');
    expect(isSupabaseConfigured).toBe(true);

    const status = await checkSupabaseConnectivity();
    expect(status).toEqual({ ok: true });
  });

  it('reports unreachable when fetch rejects with DNS/network error', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://paused.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key-value');

    globalThis.fetch = vi.fn().mockRejectedValueOnce(
      new TypeError('Failed to fetch'),
    ) as typeof fetch;

    const { checkSupabaseConnectivity } = await import('../lib/supabase');
    const status = await checkSupabaseConnectivity();
    expect(status.ok).toBe(false);
    expect(status.reason).toBe('unreachable');
    expect(status.detail).toContain('Failed to fetch');
  });

  it('reports http_error when server responds with 5xx', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://demo.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key-value');

    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response('Service Unavailable', { status: 503 }),
    ) as typeof fetch;

    const { checkSupabaseConnectivity } = await import('../lib/supabase');
    const status = await checkSupabaseConnectivity();
    expect(status.ok).toBe(false);
    expect(status.reason).toBe('http_error');
  });
});

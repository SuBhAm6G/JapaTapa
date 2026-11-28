import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isSupabaseConfigured,
  resetLazySupabaseClientForTests,
  syncWithCloud,
} from '../src/sync';

describe('Optional Supabase sync fallback', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    resetLazySupabaseClientForTests();
  });

  it('gracefully disables cloud sync when environment variables are absent', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');

    expect(isSupabaseConfigured()).toBe(false);
    const res = await syncWithCloud();
    expect(res).toEqual({ status: 'skipped', reason: 'not-configured' });
  });

  it('skips sync cleanly when offline even if configured', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key-placeholder');

    const onlineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const res = await syncWithCloud();
    expect(res).toEqual({ status: 'skipped', reason: 'offline' });
    onlineSpy.mockRestore();
  });
});

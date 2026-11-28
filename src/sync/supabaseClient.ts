import type { SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseEnvConfig {
  readonly url: string;
  readonly anonKey: string;
}

export function getSupabaseEnvConfig(): SupabaseEnvConfig | null {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnvConfig() !== null;
}

let cachedClient: SupabaseClient | null = null;

/**
 * Dynamically imports @supabase/supabase-js only when cloud features are invoked,
 * keeping offline and Guest Mode bundle overhead at zero.
 */
export async function getLazySupabaseClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseEnvConfig();
  if (!config) {
    return null;
  }
  if (cachedClient) {
    return cachedClient;
  }

  const { createClient } = await import('@supabase/supabase-js');
  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return cachedClient;
}

export function resetLazySupabaseClientForTests(): void {
  cachedClient = null;
}

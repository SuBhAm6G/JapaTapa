import { z } from 'zod';
import {
  JapaSessionRecordSchema,
  UserPreferencesSchema,
  type JapaSessionRecord,
} from '../domain';
import {
  getAllSessionRecords,
  loadUserPreferences,
  saveSessionRecordsBatch,
  saveUserPreferences,
  setSyncMetaValue,
} from '../storage';
import { getLazySupabaseClient, isSupabaseConfigured } from './supabaseClient';

export interface AuthUserSummary {
  readonly id: string;
  readonly email: string | null;
}

export type SyncResult =
  | { readonly status: 'synced'; readonly pushed: number; readonly pulled: number; readonly syncedAt: string }
  | { readonly status: 'skipped'; readonly reason: 'not-configured' | 'offline' | 'unauthenticated' }
  | { readonly status: 'error'; readonly message: string };

interface RemoteSessionRow {
  id: string;
  user_id: string;
  mantra_id: string;
  started_at: string;
  ended_at: string;
  local_date: string;
  target_count: number;
  completed_count: number;
  extended_count: number;
  duration_seconds: number;
  pace: string;
  mode: string;
  completed: boolean;
  updated_at: string;
  deleted_at: string | null;
}

const RemotePreferencesEnvelopeSchema = z.object({
  preferences: UserPreferencesSchema,
});

function toRemoteSessionRow(session: JapaSessionRecord, userId: string): RemoteSessionRow {
  return {
    id: session.id,
    user_id: userId,
    mantra_id: session.mantraId,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    local_date: session.localDate,
    target_count: session.targetCount,
    completed_count: session.completedCount,
    extended_count: session.extendedCount,
    duration_seconds: session.durationSeconds,
    pace: session.pace,
    mode: session.mode,
    completed: session.completed,
    updated_at: session.updatedAt,
    deleted_at: session.deletedAt ?? null,
  };
}

function fromRemoteSessionRow(row: RemoteSessionRow): JapaSessionRecord | null {
  const parsed = JapaSessionRecordSchema.safeParse({
    id: row.id,
    mantraId: row.mantra_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    localDate: row.local_date,
    targetCount: row.target_count,
    completedCount: row.completed_count,
    extendedCount: row.extended_count,
    durationSeconds: row.duration_seconds,
    pace: row.pace,
    mode: row.mode,
    completed: row.completed,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at ?? null,
  });
  return parsed.success ? parsed.data : null;
}

export async function getCurrentAuthUser(): Promise<AuthUserSummary | null> {
  if (!isSupabaseConfigured()) return null;
  const client = await getLazySupabaseClient();
  if (!client) return null;

  const { data, error } = await client.auth.getUser();
  if (error) return null;

  return {
    id: data.user.id,
    email: data.user.email ?? null,
  };
}

export async function signInWithPassword(email: string, password: string): Promise<AuthUserSummary> {
  const client = await getLazySupabaseClient();
  if (!client) {
    throw new Error('Cloud sync is not configured in this environment.');
  }
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(error.message);
  }
  return { id: data.user.id, email: data.user.email ?? null };
}

export async function signUpWithPassword(email: string, password: string): Promise<{
  readonly user: AuthUserSummary | null;
  readonly needsEmailVerification: boolean;
}> {
  const client = await getLazySupabaseClient();
  if (!client) {
    throw new Error('Cloud sync is not configured in this environment.');
  }
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) {
    throw new Error(error.message);
  }
  return {
    user: data.user ? { id: data.user.id, email: data.user.email ?? null } : null,
    needsEmailVerification: !data.session,
  };
}

export async function sendMagicLink(email: string): Promise<void> {
  const client = await getLazySupabaseClient();
  if (!client) {
    throw new Error('Cloud sync is not configured in this environment.');
  }
  const { error } = await client.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function signOutCloud(): Promise<void> {
  const client = await getLazySupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

/**
 * Local-first bidirectional sync:
 * 1. Reads local IndexedDB sessions and preferences.
 * 2. Pulls remote rows for the signed-in user.
 * 3. Resolves conflicts by newest updatedAt without overwriting newer local records.
 * 4. Upserts newer local rows idempotently by UUID.
 */
export async function syncWithCloud(): Promise<SyncResult> {
  if (!isSupabaseConfigured()) {
    return { status: 'skipped', reason: 'not-configured' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'skipped', reason: 'offline' };
  }

  try {
    const client = await getLazySupabaseClient();
    if (!client) {
      return { status: 'skipped', reason: 'not-configured' };
    }

    const { data: userData, error: userErr } = await client.auth.getUser();
    if (userErr) {
      return { status: 'skipped', reason: 'unauthenticated' };
    }

    const userId = userData.user.id;
    const [localSessions, localPrefs] = await Promise.all([
      getAllSessionRecords(),
      loadUserPreferences(),
    ]);

    const { data: remoteRowsRaw, error: pullErr } = await client
      .from('japa_sessions')
      .select('*')
      .eq('user_id', userId);

    if (pullErr) {
      return { status: 'error', message: pullErr.message };
    }

    const remoteMap = new Map<string, JapaSessionRecord>();
    for (const row of remoteRowsRaw as RemoteSessionRow[]) {
      const parsed = fromRemoteSessionRow(row);
      if (parsed) {
        remoteMap.set(parsed.id, parsed);
      }
    }

    const toPush: RemoteSessionRow[] = [];
    const toPullLocal: JapaSessionRecord[] = [];
    const localMap = new Map<string, JapaSessionRecord>(localSessions.map((s) => [s.id, s]));

    for (const local of localSessions) {
      const remote = remoteMap.get(local.id);
      if (!remote || Date.parse(local.updatedAt) > Date.parse(remote.updatedAt)) {
        toPush.push(toRemoteSessionRow(local, userId));
      }
    }

    for (const remote of remoteMap.values()) {
      const local = localMap.get(remote.id);
      if (!local || Date.parse(remote.updatedAt) > Date.parse(local.updatedAt)) {
        toPullLocal.push(remote);
      }
    }

    if (toPush.length > 0) {
      const { error: upsertErr } = await client
        .from('japa_sessions')
        .upsert(toPush, { onConflict: 'id' });
      if (upsertErr) {
        return { status: 'error', message: upsertErr.message };
      }
    }

    if (toPullLocal.length > 0) {
      await saveSessionRecordsBatch(toPullLocal);
    }

    // Sync user_preferences (newest updatedAt wins)
    const prefRes = await client
      .from('user_preferences')
      .select('preferences')
      .eq('user_id', userId)
      .maybeSingle();

    const parsedRemotePrefs = RemotePreferencesEnvelopeSchema.safeParse(prefRes.data);

    if (
      parsedRemotePrefs.success &&
      Date.parse(parsedRemotePrefs.data.preferences.updatedAt) > Date.parse(localPrefs.updatedAt)
    ) {
      await saveUserPreferences(parsedRemotePrefs.data.preferences);
    } else {
      await client.from('user_preferences').upsert(
        {
          user_id: userId,
          schema_version: localPrefs.schemaVersion,
          preferences: localPrefs,
          updated_at: localPrefs.updatedAt,
        },
        { onConflict: 'user_id' },
      );
    }

    const syncedAt = new Date().toISOString();
    await setSyncMetaValue('lastSyncedAt', syncedAt);

    return {
      status: 'synced',
      pushed: toPush.length,
      pulled: toPullLocal.length,
      syncedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unexpected sync error.',
    };
  }
}

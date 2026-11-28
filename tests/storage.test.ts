import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildBackupPayload,
  clearActiveSession,
  getAllSessionRecords,
  importBackupFromJson,
  loadActiveSession,
  replaceAllSessions,
  saveActiveSession,
  saveSessionRecord,
  softDeleteSessionRecord,
} from '../src/storage';
import { createDefaultPreferences, type ActiveSessionState, type JapaSessionRecord } from '../src/domain';

describe('IndexedDB crash recovery & Zod backup validation', () => {
  beforeEach(async () => {
    await clearActiveSession();
    await replaceAllSessions([]);
  });

  it('persists and recovers mid-session active state across reloads', async () => {
    const active: ActiveSessionState = {
      id: 'active-1',
      mantraId: 'krishna-klesha-nashaya',
      script: 'devanagari',
      targetCount: 108,
      initialTargetCount: 108,
      completedCount: 42,
      elapsedActiveMs: 315000,
      pace: 'madhya',
      mode: 'manual',
      startedAt: '2026-11-28T05:00:00.000Z',
      lastUpdatedAt: '2026-11-28T05:05:15.000Z',
      isPaused: false,
    };

    await saveActiveSession(active);
    const recovered = await loadActiveSession();
    expect(recovered).toEqual(active);

    await clearActiveSession();
    expect(await loadActiveSession()).toBeNull();
  });

  it('exports and merges valid JSON backups while rejecting malformed or corrupted payloads', async () => {
    const session1: JapaSessionRecord = {
      id: 'uuid-1',
      mantraId: 'krishna-klesha-nashaya',
      startedAt: '2026-11-28T05:00:00.000Z',
      endedAt: '2026-11-28T05:10:00.000Z',
      localDate: '2026-11-28',
      targetCount: 27,
      completedCount: 27,
      extendedCount: 0,
      durationSeconds: 600,
      pace: 'madhya',
      mode: 'manual',
      completed: true,
      updatedAt: '2026-11-28T05:10:00.000Z',
      deletedAt: null,
    };

    await saveSessionRecord(session1);
    const exported = await buildBackupPayload();
    expect(exported.app).toBe('JapaTapa');
    expect(exported.sessions).toHaveLength(1);

    // Reject invalid JSON
    await expect(importBackupFromJson('{not-json', 'merge')).rejects.toThrow(/not valid JSON/i);

    // Reject non-multiple-of-3 corrupted payload
    const corrupted = {
      app: 'JapaTapa',
      schemaVersion: 1,
      exportedAt: '2026-11-28T05:20:00.000Z',
      preferences: createDefaultPreferences(),
      sessions: [{ ...session1, id: 'uuid-bad', targetCount: 10 }],
    };
    await expect(importBackupFromJson(JSON.stringify(corrupted), 'merge')).rejects.toThrow();

    // Merge another valid session
    const validIncoming = {
      app: 'JapaTapa',
      schemaVersion: 1,
      exportedAt: '2026-11-28T05:20:00.000Z',
      preferences: createDefaultPreferences(),
      sessions: [{ ...session1, id: 'uuid-2', completedCount: 54, targetCount: 54 }],
    };
    const summary = await importBackupFromJson(JSON.stringify(validIncoming), 'merge');
    expect(summary.totalSessionsAfter).toBe(2);

    // Soft delete works cleanly
    await softDeleteSessionRecord('uuid-1');
    const all = await getAllSessionRecords();
    const deleted = all.find((s) => s.id === 'uuid-1');
    expect(deleted?.deletedAt).toBeTruthy();
  });
});
